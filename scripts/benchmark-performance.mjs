import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const ROOT = path.resolve(import.meta.dirname || path.dirname(new URL(import.meta.url).pathname), "..");
const BUDGETS = JSON.parse(fs.readFileSync(path.join(ROOT, "tests/performance/perf-budgets.config.json"), "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseArgs() {
  const args = { mode: "fast", minutes: 60, output: "", skipDev: false };
  for (const a of process.argv.slice(2)) {
    if (a.startsWith("--mode=")) args.mode = a.split("=")[1];
    else if (a.startsWith("--minutes=")) args.minutes = Math.max(1, Number(a.split("=")[1]) || 60);
    else if (a.startsWith("--output=")) args.output = a.split("=")[1];
    else if (a === "--skip-dev") args.skipDev = true;
  }
  return args;
}

function findChromePath() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const candidates = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  try {
    const cmd = process.platform === "win32" ? "where chrome" : "which chrome || which google-chrome || which chromium || which chromium-browser";
    const found = execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split(/\r?\n/)[0];
    if (found) return found;
  } catch {}
  throw new Error("Could not locate Chrome/Chromium binary. Set CHROME_PATH environment variable.");
}

function median(arr) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function percentile(arr, p) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

function killTree(pid) {
  if (!pid) return;
  try {
    if (process.platform === "win32") {
      execSync(`taskkill /pid ${pid} /T /F`, { stdio: "ignore" });
    } else {
      try {
        process.kill(-pid, "SIGKILL");
      } catch {
        process.kill(pid, "SIGKILL");
      }
    }
  } catch {}
}

function spawnNext(cmdArgs, port, envExtra = {}) {
  const isWin = process.platform === "win32";
  const nextBin = path.join(ROOT, isWin ? "node_modules\\.bin\\next.cmd" : "node_modules/.bin/next");
  const serverLogs = [];
  const pushLog = (chunk) => {
    const line = String(chunk).trim();
    if (!line) return;
    serverLogs.push(line.slice(0, 300));
    if (serverLogs.length > 30) serverLogs.shift();
  };
  const proc = isWin
    ? spawn("cmd.exe", ["/c", nextBin, ...cmdArgs, "-p", String(port), "-H", "127.0.0.1"], {
        cwd: ROOT,
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env, PORT: String(port), ...envExtra },
      })
    : spawn(nextBin, [...cmdArgs, "-p", String(port), "-H", "127.0.0.1"], {
        cwd: ROOT,
        detached: true,
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env, PORT: String(port), ...envExtra },
      });
  // Drain streams continuously so Windows 64KB pipe buffers never block Next.js child processes
  proc.stdout.on("data", pushLog);
  proc.stderr.on("data", pushLog);
  proc.on("error", (err) => pushLog(`SPAWN_ERROR: ${err.message}`));
  proc._ksaiLogs = serverLogs;
  proc.on("exit", (code, sig) => {
    proc._ksaiExited = `code=${code} sig=${sig}`;
  });
  return proc;
}

async function waitForServer(url, timeoutMs = 90000, proc = null) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (proc && proc._ksaiExited) {
      throw new Error(`Next.js server exited prematurely (${proc._ksaiExited}): ${(proc._ksaiLogs || []).slice(-10).join(" | ")}`);
    }
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.status < 500) return true;
    } catch {}
    await sleep(300);
  }
  throw new Error(`Timed out waiting for server at ${url}. Logs: ${(proc?._ksaiLogs || []).slice(-10).join(" | ")}`);
}

async function waitForCdp(port, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === "page");
        if (page?.webSocketDebuggerUrl) return { wsUrl: page.webSocketDebuggerUrl, targetId: page.id };
      }
    } catch {}
    await sleep(250);
  }
  throw new Error(`Timed out waiting for Chrome CDP on port ${port}`);
}

function assertWebSocketSupport() {
  if (typeof globalThis.WebSocket !== "function") {
    throw new Error(
      `Global WebSocket is unavailable in Node ${process.version}. Use Node.js 22+ LTS or supply a WebSocket polyfill.`
    );
  }
}

class CdpClient {
  constructor(wsUrl) {
    assertWebSocketSupport();
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this._onMessage = null;
    this._onClose = null;
  }
  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", () => reject(new Error("CDP WebSocket connection failed")), { once: true });
    });
    this._onMessage = (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const cb of this.listeners.get(msg.method) || []) cb(msg.params);
      }
    };
    this._onClose = () => {
      for (const { reject } of this.pending.values()) reject(new Error("CDP WebSocket closed"));
      this.pending.clear();
    };
    this.ws.addEventListener("message", this._onMessage);
    this.ws.addEventListener("close", this._onClose);
  }
  send(method, params = {}, timeoutMs = 20000) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout on ${method}`));
        }
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(t);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(t);
          reject(e);
        },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(method, cb) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(cb);
  }
  async eval(expr) {
    const res = await this.send("Runtime.evaluate", {
      expression: expr,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || "Eval error");
    }
    return res.result?.value;
  }
  close() {
    try {
      if (this._onMessage) this.ws.removeEventListener("message", this._onMessage);
      if (this._onClose) this.ws.removeEventListener("close", this._onClose);
      for (const { reject } of this.pending.values()) reject(new Error("CDP client closed"));
      this.pending.clear();
      this.listeners.clear();
      this.ws.close();
    } catch {}
  }
}

async function launchBrowserAndServer(cmdArgs, port, cdpPort, envExtra = {}, installTimerHook = false) {
  const chromePath = findChromePath();
  console.log(`[Perf] Launching Next (${cmdArgs.join(" ")}) + Chrome (${chromePath}) on ports ${port}/${cdpPort}`);
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), `ksai-perf-${port}-`));
  const proc = spawnNext(cmdArgs, port, envExtra);
  const baseUrl = `http://127.0.0.1:${port}`;
  await waitForServer(baseUrl, 90000, proc);

  const chromeErr = [];
  let chromeExited = null;
  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--disable-gpu",
      "--window-size=1440,900",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] }
  );
  chrome.stderr.on("data", (d) => {
    chromeErr.push(String(d).slice(0, 400));
    if (chromeErr.length > 25) chromeErr.shift();
  });
  chrome.on("error", (err) => chromeErr.push(`CHROME_SPAWN_ERROR: ${err.message}`));
  chrome.on("exit", (code, sig) => {
    chromeExited = `code=${code} sig=${sig}`;
  });
  let wsUrl;
  let targetId;
  try {
    ({ wsUrl, targetId } = await waitForCdp(cdpPort));
  } catch (err) {
    killTree(chrome.pid);
    killTree(proc.pid);
    throw new Error(`${err.message} (chromePath=${chromePath}, exited=${chromeExited}, stderr=${chromeErr.join("").slice(0, 800)})`);
  }
  const cdp = new CdpClient(wsUrl);
  await cdp.connect();
  await cdp.send("Page.enable");
  await cdp.send("Network.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Performance.enable");
  await cdp.send("HeapProfiler.enable");

  if (installTimerHook) {
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `(() => {
        if (window.__ksaiTimerHookInstalled) return;
        window.__ksaiTimerHookInstalled = true;
        const activeTimeouts = new Set();
        const activeIntervals = new Set();
        const origSetTimeout = window.setTimeout.bind(window);
        const origClearTimeout = window.clearTimeout.bind(window);
        const origSetInterval = window.setInterval.bind(window);
        const origClearInterval = window.clearInterval.bind(window);
        window.setTimeout = function(fn, delay, ...args) {
          const id = origSetTimeout(function(...cbArgs) {
            activeTimeouts.delete(id);
            if (typeof fn === "function") return fn.apply(this, cbArgs);
            return eval(fn);
          }, delay, ...args);
          activeTimeouts.add(id);
          return id;
        };
        window.clearTimeout = function(id) {
          activeTimeouts.delete(id);
          return origClearTimeout(id);
        };
        window.setInterval = function(fn, delay, ...args) {
          const id = origSetInterval(fn, delay, ...args);
          activeIntervals.add(id);
          return id;
        };
        window.clearInterval = function(id) {
          activeIntervals.delete(id);
          return origClearInterval(id);
        };
        window.__ksaiActiveTimers = () => ({
          activeTimeouts: activeTimeouts.size,
          activeIntervals: activeIntervals.size,
        });
      })();`,
    });
  }

  const requests = [];
  const docNavs = [];
  const consoleErrors = [];
  const pageExceptions = [];

  cdp.on("Network.requestWillBeSent", (p) => {
    if (!p.request.url.startsWith("http")) return;
    requests.push({
      id: p.requestId,
      method: p.request.method,
      url: p.request.url,
      done: false,
      bytes: 0,
      status: 0,
    });
    if (p.type === "Document") docNavs.push(p.request.url);
  });
  cdp.on("Network.requestServedFromCache", (p) => {
    const r = requests.find((x) => x.id === p.requestId);
    if (r) r.done = true;
  });
  cdp.on("Network.responseReceived", (p) => {
    const r = requests.find((x) => x.id === p.requestId);
    if (r) {
      r.status = p.response.status;
      r.bytes = p.response.encodedDataLength || 0;
    }
  });
  cdp.on("Network.loadingFinished", (p) => {
    const r = requests.find((x) => x.id === p.requestId);
    if (r) {
      r.bytes = p.encodedDataLength || r.bytes;
      r.done = true;
    }
  });
  cdp.on("Network.loadingFailed", (p) => {
    const r = requests.find((x) => x.id === p.requestId);
    if (r) {
      r.failed = true;
      r.done = true;
    }
  });
  cdp.on("Runtime.consoleAPICalled", (p) => {
    if (p.type === "error") {
      const txt = (p.args || []).map((a) => a.value ?? a.description ?? "").join(" ");
      consoleErrors.push(txt.slice(0, 200));
    }
  });
  cdp.on("Runtime.exceptionThrown", (p) => {
    const desc = p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || "Runtime exception";
    pageExceptions.push(String(desc).slice(0, 200));
  });

  async function measure(fn, settleWindowMs = 220) {
    const sReq = requests.length;
    const sDoc = docNavs.length;
    const t0 = performance.now();
    await fn();
    const firstVisualMs = Math.round(performance.now() - t0);
    let idleStart = performance.now();
    let lastActivityMs = idleStart;
    let lastLen = requests.length;
    while (performance.now() - t0 < 8000) {
      await sleep(25);
      const recent = requests.slice(sReq);
      if (requests.length !== lastLen || recent.some((r) => !r.done)) {
        lastLen = requests.length;
        idleStart = performance.now();
        lastActivityMs = idleStart;
      } else if (performance.now() - idleStart >= settleWindowMs) {
        break;
      }
    }
    const usableMs = Math.max(firstVisualMs, Math.round(lastActivityMs - t0));
    const stepReqs = requests.slice(sReq);
    // Exclude /api/telemetry/perf beacons from feature API count and duplicate checks
    const featureApiReqs = stepReqs.filter(
      (r) => r.url.includes("/api/") && !r.url.includes("/api/telemetry/perf")
    );
    const dupMap = new Map();
    const duplicates = [];
    for (const r of featureApiReqs) {
      if (r.failed) continue;
      const key = `${r.method} ${r.url.replace(baseUrl, "")}`;
      dupMap.set(key, (dupMap.get(key) || 0) + 1);
      if (dupMap.get(key) === 2) duplicates.push(key);
    }

    const perf = await cdp.send("Performance.getMetrics");
    const heapMb = Number(
      ((perf.metrics.find((m) => m.name === "JSHeapUsedSize")?.value || 0) / 1024 / 1024).toFixed(2)
    );

    // Keep global requests array bounded during long endurance runs
    if (requests.length > 2500) {
      requests.splice(0, requests.length - 500);
    }
    if (docNavs.length > 500) {
      docNavs.splice(0, docNavs.length - 100);
    }

    return {
      firstVisualMs,
      usableMs,
      hardReloads: docNavs.slice(sDoc).length,
      totalReqs: stepReqs.length,
      apiCount: featureApiReqs.length,
      duplicates,
      http500s: stepReqs.filter((r) => r.status >= 500).map((r) => `${r.status}:${r.url.replace(baseUrl, "")}`),
      http4xxs: stepReqs
        .filter((r) => r.status >= 400 && r.status < 500)
        .map((r) => `${r.status}:${r.url.replace(baseUrl, "")}`),
      transferKB: Math.round(stepReqs.reduce((a, b) => a + (b.bytes || 0), 0) / 1024),
      heapMb,
    };
  }

  async function sampleDiagnostics(label) {
    try {
      await cdp.send("HeapProfiler.collectGarbage");
      await sleep(80);
      await cdp.send("HeapProfiler.collectGarbage");
    } catch {}
    const perf = await cdp.send("Performance.getMetrics");
    const getMetric = (name) => perf.metrics.find((m) => m.name === name)?.value ?? 0;

    let windowListeners = -1;
    let documentListeners = -1;
    try {
      const winObj = await cdp.send("Runtime.evaluate", { expression: "window", returnByValue: false });
      const winListenersRes = await cdp.send("DOMDebugger.getEventListeners", {
        objectId: winObj.result.objectId,
        depth: 1,
      });
      windowListeners = (winListenersRes.listeners || []).length;
      const docObj = await cdp.send("Runtime.evaluate", { expression: "document", returnByValue: false });
      const docListenersRes = await cdp.send("DOMDebugger.getEventListeners", {
        objectId: docObj.result.objectId,
        depth: 1,
      });
      documentListeners = (docListenersRes.listeners || []).length;
    } catch {}

    const timerInfo = installTimerHook
      ? await cdp.eval(`window.__ksaiActiveTimers ? window.__ksaiActiveTimers() : { activeTimeouts: -1, activeIntervals: -1 }`).catch(() => ({
          activeTimeouts: -1,
          activeIntervals: -1,
        }))
      : { activeTimeouts: -1, activeIntervals: -1 };

    const domCountEval = await cdp.eval(`document.querySelectorAll('*').length`).catch(() => -1);
    const inFlightRequests = requests.filter((r) => !r.done).length;

    return {
      label,
      timestamp: new Date().toISOString(),
      jsHeapUsedMb: Number((getMetric("JSHeapUsedSize") / 1024 / 1024).toFixed(2)),
      jsHeapTotalMb: Number((getMetric("JSHeapTotalSize") / 1024 / 1024).toFixed(2)),
      cdpDomNodes: Math.round(getMetric("Nodes")),
      domElementsCount: domCountEval,
      cdpJsEventListeners: Math.round(getMetric("JSEventListeners")),
      windowListeners,
      documentListeners,
      activeNetworkRequests: inFlightRequests,
      activeTimeouts: timerInfo.activeTimeouts,
      activeIntervals: timerInfo.activeIntervals,
      consoleErrorsCount: consoleErrors.length,
      pageExceptionsCount: pageExceptions.length,
    };
  }

  return {
    baseUrl,
    cdp,
    cdpPort,
    targetId,
    measure,
    sampleDiagnostics,
    consoleErrors,
    pageExceptions,
    cleanup: () => {
      cdp.close();
      killTree(chrome.pid);
      killTree(proc.pid);
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {}
    },
  };
}

function summarize(name, runs) {
  const fv = runs.map((r) => r.firstVisualMs);
  const us = runs.map((r) => r.usableMs);
  const api = runs.map((r) => r.apiCount);
  const kb = runs.map((r) => r.transferKB);
  const heap = runs.map((r) => r.heapMb);
  const reloads = runs.reduce((s, r) => s + r.hardReloads, 0);
  const dups = [...new Set(runs.flatMap((r) => r.duplicates))];
  const fails500 = [...new Set(runs.flatMap((r) => r.http500s))];
  return {
    name,
    runsCount: runs.length,
    firstVisualMedianMs: median(fv),
    firstVisualP95Ms: percentile(fv, 95),
    usableMedianMs: median(us),
    usableP95Ms: percentile(us, 95),
    apiCountMedian: median(api),
    transferKBMedian: median(kb),
    heapMbMedian: median(heap),
    hardReloadsTotal: reloads,
    duplicateApiRequests: dups,
    http500s: fails500,
  };
}

function checkBundleBudgets() {
  const failures = [];
  const chunksDir = path.join(ROOT, ".next/static/chunks");
  if (!fs.existsSync(chunksDir)) {
    throw new Error("Missing .next/static/chunks. Run `npm run build` before running fast performance benchmarks.");
  }

  const walkBytes = (dir) => {
    let total = 0;
    let largest = { file: "", bytes: 0 };
    const stack = [dir];
    while (stack.length) {
      const cur = stack.pop();
      for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
        const full = path.join(cur, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else if (entry.isFile()) {
          const sz = fs.statSync(full).size;
          total += sz;
          if (full.endsWith(".js") && sz > largest.bytes) {
            largest = { file: path.relative(ROOT, full), bytes: sz };
          }
        }
      }
    }
    return { total, largest };
  };

  const staticStats = walkBytes(path.join(ROOT, ".next/static"));
  const logoBytes = fs.existsSync(path.join(ROOT, "public/logo.png"))
    ? fs.statSync(path.join(ROOT, "public/logo.png")).size
    : 0;

  if (staticStats.total > BUDGETS.bundleBudgets.maxStaticTotalBytes) {
    failures.push(`.next/static size ${staticStats.total} exceeds budget ${BUDGETS.bundleBudgets.maxStaticTotalBytes}`);
  }
  if (staticStats.largest.bytes > BUDGETS.bundleBudgets.maxSingleChunkBytes) {
    failures.push(`Largest JS chunk ${staticStats.largest.file} (${staticStats.largest.bytes}) exceeds budget ${BUDGETS.bundleBudgets.maxSingleChunkBytes}`);
  }
  if (logoBytes > BUDGETS.bundleBudgets.maxLogoPngBytes) {
    failures.push(`public/logo.png (${logoBytes} bytes) exceeds budget ${BUDGETS.bundleBudgets.maxLogoPngBytes}`);
  }

  return {
    staticTotalBytes: staticStats.total,
    largestChunk: staticStats.largest,
    logoPngBytes: logoBytes,
    failures,
  };
}

async function loginWithForm(cdp, baseUrl, email, password, expectedPathPrefix, contentCheck) {
  await cdp.send("Page.navigate", { url: `${baseUrl}/auth` });
  for (let i = 0; i < 200; i++) {
    const ready = await cdp.eval(`document.readyState === "complete" && Boolean(document.querySelector('input[type="email"]'))`).catch(() => false);
    if (ready) break;
    await sleep(40);
  }
  await sleep(300);
  await cdp.eval(`(() => {
    const e = document.querySelector('input[type="email"]');
    const p = document.querySelector('input[type="password"]');
    const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    s.call(e, ${JSON.stringify(email)}); e.dispatchEvent(new Event('input', { bubbles: true }));
    s.call(p, ${JSON.stringify(password)}); p.dispatchEvent(new Event('input', { bubbles: true }));
    e.closest('form').querySelector('button[type="submit"]').click();
  })()`);
  for (let i = 0; i < 400; i++) {
    const ok = await cdp
      .eval(`window.location.pathname.startsWith(${JSON.stringify(expectedPathPrefix)}) && (${contentCheck})`)
      .catch(() => false);
    if (ok) return;
    await sleep(80);
  }
  const curPath = await cdp.eval(`window.location.pathname`).catch(() => "?");
  const curText = await cdp.eval(`(document.body.innerText || "").slice(0, 120)`).catch(() => "");
  throw new Error(`Login timed out for ${email} -> ${expectedPathPrefix} (at ${curPath}: ${curText.replace(/\s+/g, " ")})`);
}

async function logoutViaSidebar(cdp) {
  await cdp.eval(`(async () => {
    const findLogout = () => Array.from(document.querySelectorAll('button')).find(x => x.textContent && x.textContent.trim() === 'Logout');
    let b = findLogout();
    if (!b) {
      const profileBtn = Array.from(document.querySelectorAll('header button')).find(x => x.textContent && (x.textContent.includes('Admin') || x.textContent.includes('BN')));
      if (profileBtn) {
        profileBtn.click();
        await new Promise(r => setTimeout(r, 150));
        b = findLogout();
      }
    }
    if (!b) throw new Error('Logout button not found');
    b.click();
  })()`);
  for (let i = 0; i < 200; i++) {
    const onAuth = await cdp
      .eval(`window.location.pathname === "/auth" && document.readyState === "complete" && Boolean(document.querySelector('input[type="email"]'))`)
      .catch(() => false);
    if (onAuth) return;
    await sleep(60);
  }
  throw new Error("Logout did not return to /auth");
}

async function clickSidebarAndWait(cdp, label, expectedExactPath) {
  let clicked = false;
  for (let w = 0; w < 300; w++) {
    clicked = await cdp
      .eval(`(() => {
        const btns = Array.from(document.querySelectorAll('aside button, aside a'));
        const el = btns.find(b => b.textContent && b.textContent.trim().includes(${JSON.stringify(label)}));
        if (!el) return false;
        el.click();
        return true;
      })()`)
      .catch(() => false);
    if (clicked) break;
    await sleep(40);
  }
  if (!clicked) {
    const curPath = await cdp.eval(`window.location.pathname`).catch(() => "?");
    throw new Error(`Nav item missing: ${label} (at ${curPath})`);
  }
  const waitBodyCheck =
    expectedExactPath === "/editor"
      ? `(document.body.innerText || "").trim().length > 20`
      : `document.querySelectorAll('aside button, aside a').length > 0`;
  for (let i = 0; i < 600; i++) {
    const ok = await cdp
      .eval(`window.location.pathname === ${JSON.stringify(expectedExactPath)} && (${waitBodyCheck})`)
      .catch(() => false);
    if (ok) return;
    await sleep(35);
  }
  throw new Error(`Navigation timed out waiting for ${expectedExactPath}`);
}

function getBenchCredentials() {
  return {
    studentEmail: process.env.KSAI_BENCH_STUDENT_EMAIL || "",
    studentPassword: process.env.KSAI_BENCH_STUDENT_PASSWORD || "",
    adminEmail: process.env.KSAI_BENCH_ADMIN_EMAIL || "",
    adminPassword: process.env.KSAI_BENCH_ADMIN_PASSWORD || "",
  };
}

async function runFastMode() {
  const failures = [];
  let bundleStats = null;
  let prodSummary = [];
  let devSummaries = [];
  let fatalError = null;
  const outPath = parseArgs().output || path.join(ROOT, ".next/perf-fast-report.json");

  try {
  assertWebSocketSupport();
  console.log(`[Perf] Runtime: Node ${process.version} | WebSocket=${typeof globalThis.WebSocket}`);
  console.log("=== 1. Unit, Privacy & Leak-Prevention Suite ===");
  execSync("node tests/performance/unit-and-cache.test.mjs", { cwd: ROOT, stdio: "inherit" });

  console.log("\n=== 2. Production Static Bundle & Asset Budgets ===");
  bundleStats = checkBundleBudgets();
  console.log(JSON.stringify(bundleStats));
  failures.push(...bundleStats.failures);

  console.log("\n=== 3. Production next start Cold / & /auth (5x) ===");
  const prodCtx = await launchBrowserAndServer(["start"], 3040, 9260, {
    NODE_ENV: "production",
    DATABASE_URL: process.env.KSAI_PROD_DATABASE_URL || "postgresql://build:build@127.0.0.1:5432/build",
  });
  const homeRuns = [];
  const authRuns = [];
  try {
    for (let i = 0; i < 5; i++) {
      await prodCtx.cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      await prodCtx.cdp.send("Page.navigate", { url: "about:blank" });
      await sleep(80);
      homeRuns.push(
        await prodCtx.measure(async () => {
          await prodCtx.cdp.send("Page.navigate", { url: `${prodCtx.baseUrl}/` });
          for (let k = 0; k < 150; k++) {
            const ok = await prodCtx.cdp
              .eval(`document.readyState === "complete" && (document.body.innerText || "").includes("Build Smarter")`)
              .catch(() => false);
            if (ok) break;
            await sleep(25);
          }
        })
      );
    }
    for (let i = 0; i < 5; i++) {
      await prodCtx.cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      await prodCtx.cdp.send("Page.navigate", { url: "about:blank" });
      await sleep(80);
      authRuns.push(
        await prodCtx.measure(async () => {
          await prodCtx.cdp.send("Page.navigate", { url: `${prodCtx.baseUrl}/auth` });
          for (let k = 0; k < 150; k++) {
            const ok = await prodCtx.cdp
              .eval(`document.readyState === "complete" && Boolean(document.querySelector('input[type="email"]'))`)
              .catch(() => false);
            if (ok) break;
            await sleep(25);
          }
        })
      );
    }
  } finally {
    prodCtx.cleanup();
  }

  prodSummary = [
    summarize("PROD next start COLD / (Home)", homeRuns),
    summarize("PROD next start COLD /auth", authRuns),
  ];
  for (const row of prodSummary) {
    console.log(JSON.stringify(row));
    if (row.http500s.length) failures.push(`${row.name} returned HTTP 500s: ${row.http500s.join(",")}`);
  }
  const coldHome = prodSummary[0];
  if (coldHome.firstVisualMedianMs > BUDGETS.prodColdHomeBudgets.maxFirstVisualMedianMs) {
    failures.push(`Cold / firstVisual median ${coldHome.firstVisualMedianMs}ms > ${BUDGETS.prodColdHomeBudgets.maxFirstVisualMedianMs}ms`);
  }
  if (coldHome.usableMedianMs > BUDGETS.prodColdHomeBudgets.maxUsableMedianMs) {
    failures.push(`Cold / usable median ${coldHome.usableMedianMs}ms > ${BUDGETS.prodColdHomeBudgets.maxUsableMedianMs}ms`);
  }
  if (coldHome.transferKBMedian > BUDGETS.prodColdHomeBudgets.maxTransferKB) {
    failures.push(`Cold / transfer ${coldHome.transferKBMedian}KB > ${BUDGETS.prodColdHomeBudgets.maxTransferKB}KB`);
  }

  devSummaries = [];
  const creds = getBenchCredentials();
  const hasDevDb = fs.existsSync(path.join(ROOT, "prisma/dev.db"));
  const hasCreds = Boolean(creds.studentEmail && creds.studentPassword && creds.adminEmail && creds.adminPassword);
  if (!parseArgs().skipDev && hasDevDb && hasCreds) {
    console.log("\n=== 4. Isolated Local Dev 5x Warm Navigation, Duplicate Request & API Budgets ===");
    try {
      fs.rmSync(path.join(ROOT, ".next", "dev"), { recursive: true, force: true });
    } catch {}
    const devCtx = await launchBrowserAndServer(["dev"], 3041, 9261, { NODE_ENV: "development" });
    const results = {};
    try {
      await loginWithForm(
        devCtx.cdp,
        devCtx.baseUrl,
        creds.studentEmail,
        creds.studentPassword,
        "/dashboard",
        `Boolean(document.querySelector('aside')) && (document.body.innerText || "").includes("My Courses")`
      );
      const studentTargets = [
        ["My Courses", "/courses"],
        ["Explore Courses", "/courses/catalog"],
        ["Dashboard", "/dashboard"],
        ["AI Quiz Generator", "/quiz-generator"],
        ["Certificates", "/certificates"],
        ["Leaderboard", "/leaderboard"],
        ["Settings", "/settings"],
        ["Dashboard", "/dashboard"],
      ];
      for (const [label, p] of studentTargets) {
        await devCtx.measure(() => clickSidebarAndWait(devCtx.cdp, label, p));
      }
      for (let pass = 0; pass < 5; pass++) {
        for (const [label, p] of studentTargets) {
          const key = `STUDENT WARM -> ${p}`;
          if (!results[key]) results[key] = [];
          results[key].push(await devCtx.measure(() => clickSidebarAndWait(devCtx.cdp, label, p)));
        }
      }

      await logoutViaSidebar(devCtx.cdp);
      await loginWithForm(
        devCtx.cdp,
        devCtx.baseUrl,
        creds.adminEmail,
        creds.adminPassword,
        "/admin",
        `Boolean(document.querySelector('aside')) && (document.body.innerText || "").includes("Subscriptions & Revenue")`
      );
      const adminTargets = [
        ["Users", "/admin/users"],
        ["Colleges", "/admin/colleges"],
        ["Courses", "/admin/courses"],
        ["Subscriptions & Revenue", "/admin/subscriptions"],
        ["Overview", "/admin"],
      ];
      for (const [label, p] of adminTargets) {
        await devCtx.measure(() => clickSidebarAndWait(devCtx.cdp, label, p));
      }
      for (let pass = 0; pass < 5; pass++) {
        for (const [label, p] of adminTargets) {
          const key = `ADMIN WARM -> ${p}`;
          if (!results[key]) results[key] = [];
          results[key].push(await devCtx.measure(() => clickSidebarAndWait(devCtx.cdp, label, p)));
        }
      }

      devSummaries = Object.entries(results).map(([name, runs]) => summarize(name, runs));
      for (const row of devSummaries) {
        console.log(JSON.stringify(row));
        if (row.http500s.length) failures.push(`${row.name} HTTP 500: ${row.http500s.join(",")}`);
        if (row.hardReloadsTotal > 0) failures.push(`${row.name} triggered ${row.hardReloadsTotal} hard reload(s)`);
        if (row.duplicateApiRequests.length) {
          failures.push(`${row.name} emitted duplicate API requests: ${row.duplicateApiRequests.join(", ")}`);
        }
        const routePath = row.name.split("-> ")[1];
        if (row.name.startsWith("STUDENT WARM")) {
          if (row.firstVisualMedianMs > BUDGETS.studentWarmBudgets.maxFirstVisualMedianMs) {
            failures.push(`${row.name} firstVisual median ${row.firstVisualMedianMs}ms > ${BUDGETS.studentWarmBudgets.maxFirstVisualMedianMs}ms`);
          }
          if (row.usableMedianMs > BUDGETS.studentWarmBudgets.maxUsableMedianMs) {
            failures.push(`${row.name} usable median ${row.usableMedianMs}ms > ${BUDGETS.studentWarmBudgets.maxUsableMedianMs}ms`);
          }
          const maxApi = BUDGETS.studentWarmBudgets.maxApiCount[routePath] ?? 2;
          if (row.apiCountMedian > maxApi) {
            failures.push(`${row.name} API count median ${row.apiCountMedian} > budget ${maxApi}`);
          }
        } else if (row.name.startsWith("ADMIN WARM")) {
          if (row.firstVisualMedianMs > BUDGETS.adminWarmBudgets.maxFirstVisualMedianMs) {
            failures.push(`${row.name} firstVisual median ${row.firstVisualMedianMs}ms > ${BUDGETS.adminWarmBudgets.maxFirstVisualMedianMs}ms`);
          }
          if (row.usableMedianMs > BUDGETS.adminWarmBudgets.maxUsableMedianMs) {
            failures.push(`${row.name} usable median ${row.usableMedianMs}ms > ${BUDGETS.adminWarmBudgets.maxUsableMedianMs}ms`);
          }
        }
      }
      if (devCtx.consoleErrors.length) {
        failures.push(`Console errors detected during warm benchmark: ${devCtx.consoleErrors.slice(0, 3).join(" | ")}`);
      }
      if (devCtx.pageExceptions.length) {
        failures.push(`Uncaught page exceptions detected: ${devCtx.pageExceptions.slice(0, 3).join(" | ")}`);
      }
    } finally {
      devCtx.cleanup();
    }
  } else {
    console.log("\n=== 4. Skipped authenticated dev benchmark (--skip-dev, missing prisma/dev.db, or unset KSAI_BENCH_* env vars) ===");
  }

  } catch (err) {
    fatalError = err?.stack || err?.message || String(err);
    console.error("\nFATAL BENCHMARK ERROR:", fatalError);
  } finally {
    try {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(
        outPath,
        JSON.stringify({ timestamp: new Date().toISOString(), fatalError, bundleStats, prodSummary, devSummaries, failures }, null, 2)
      );
      console.log(`\nFast performance report saved to ${outPath}`);
    } catch (writeErr) {
      console.error("Failed writing fast report:", writeErr);
    }
  }
  if (fatalError || failures.length) {
    if (failures.length) console.error("\nPERFORMANCE BUDGET FAILURES:\n - " + failures.join("\n - "));
    process.exit(1);
  }
  console.log("ALL FAST PERFORMANCE BUDGETS PASSED.");
}

async function runEnduranceMode(minutes) {
  console.log(`=== STARTING ${minutes}-MINUTE ENDURANCE STABILITY BENCHMARK ===`);
  if (!fs.existsSync(path.join(ROOT, "prisma/dev.db"))) {
    throw new Error("Isolated prisma/dev.db is required for endurance benchmark.");
  }
  const creds = getBenchCredentials();
  if (!creds.studentEmail || !creds.studentPassword || !creds.adminEmail || !creds.adminPassword) {
    throw new Error("Set KSAI_BENCH_STUDENT_EMAIL, KSAI_BENCH_STUDENT_PASSWORD, KSAI_BENCH_ADMIN_EMAIL, and KSAI_BENCH_ADMIN_PASSWORD in env before running endurance.");
  }
  try {
    fs.rmSync(path.join(ROOT, ".next", "dev"), { recursive: true, force: true });
  } catch {}

  const ctx = await launchBrowserAndServer(["dev"], 3042, 9262, { NODE_ENV: "development" }, true);
  const { cdp, baseUrl, measure, sampleDiagnostics } = ctx;
  const totalDurationMs = minutes * 60 * 1000;
  const startTimeMs = Date.now();
  const reportPath = parseArgs().output || path.join(ROOT, ".next/perf-endurance-report.json");

  const transitions = [];
  const snapshots = [];
  const http500List = [];
  let cyclesCompleted = 0;

  try {
    // Initial login & warmup
    await loginWithForm(
      cdp,
      baseUrl,
      creds.studentEmail,
      creds.studentPassword,
      "/dashboard",
      `Boolean(document.querySelector('aside')) && (document.body.innerText || "").includes("My Courses")`
    );
    const studentTargets = [
      ["My Courses", "/courses"],
      ["Explore Courses", "/courses/catalog"],
      ["Dashboard", "/dashboard"],
      ["AI Quiz Generator", "/quiz-generator"],
      ["Certificates", "/certificates"],
      ["Leaderboard", "/leaderboard"],
      ["Settings", "/settings"],
      ["Dashboard", "/dashboard"],
    ];
    for (const [label, p] of studentTargets) {
      await clickSidebarAndWait(cdp, label, p);
    }

    snapshots.push(await sampleDiagnostics("start_0m"));
    console.log("SNAPSHOT start_0m:", JSON.stringify(snapshots[snapshots.length - 1]));

    let midSampled = false;
    let roleIsAdmin = false;

    const recordRun = (routeLabel, r) => {
      transitions.push({
        tMs: Date.now() - startTimeMs,
        route: routeLabel,
        firstVisualMs: r.firstVisualMs,
        usableMs: r.usableMs,
        hardReloads: r.hardReloads,
        apiCount: r.apiCount,
      });
      if (r.http500s.length) http500List.push(...r.http500s);
    };

    while (Date.now() - startTimeMs < totalDurationMs || transitions.length < BUDGETS.enduranceBudgets.minTransitions) {
      const elapsedMs = Date.now() - startTimeMs;
      if (!midSampled && elapsedMs >= totalDurationMs * 0.5) {
        midSampled = true;
        const midSnap = await sampleDiagnostics("middle_30m");
        snapshots.push(midSnap);
        console.log("SNAPSHOT middle_30m:", JSON.stringify(midSnap));
      }

      if (!roleIsAdmin) {
        // 1. Student sidebar transitions
        for (const [label, p] of studentTargets) {
          const r = await measure(() => clickSidebarAndWait(cdp, label, p), 140);
          recordRun(`STUDENT ${p}`, r);
        }

        // 2. Open /editor (Monaco + Terminal mount) & back-navigate to /dashboard (unmount cleanup check)
        const rEditor = await measure(async () => {
          await clickSidebarAndWait(cdp, "Editor", "/editor");
          await sleep(600);
        }, 200);
        recordRun("STUDENT /editor", rEditor);

        const rBack = await measure(async () => {
          await cdp.eval(`window.history.back()`);
          for (let i = 0; i < 200; i++) {
            const onDash = await cdp
              .eval(`window.location.pathname === "/dashboard" && Boolean(document.querySelector('aside')) && (document.body.innerText || "").includes("My Courses")`)
              .catch(() => false);
            if (onDash) break;
            await sleep(40);
          }
        }, 160);
        recordRun("HISTORY BACK -> /dashboard", rBack);

        // 3. History forward & back between /dashboard and /courses
        const rCourses = await measure(() => clickSidebarAndWait(cdp, "My Courses", "/courses"), 120);
        recordRun("STUDENT /courses", rCourses);
        const rHistBack = await measure(async () => {
          await cdp.eval(`window.history.back()`);
          for (let i = 0; i < 250; i++) {
            if (await cdp.eval(`window.location.pathname === "/dashboard" && Boolean(document.querySelector('aside'))`).catch(() => false)) break;
            await sleep(40);
          }
        }, 120);
        recordRun("HISTORY BACK -> /dashboard", rHistBack);
        const rHistFwd = await measure(async () => {
          await cdp.eval(`window.history.forward()`);
          for (let i = 0; i < 250; i++) {
            if (await cdp.eval(`window.location.pathname === "/courses" && Boolean(document.querySelector('aside'))`).catch(() => false)) break;
            await sleep(40);
          }
        }, 120);
        recordRun("HISTORY FORWARD -> /courses", rHistFwd);
        recordRun("STUDENT /dashboard", await measure(() => clickSidebarAndWait(cdp, "Dashboard", "/dashboard"), 120));

        // 4. Periodic full dashboard refresh every 3 cycles
        if (cyclesCompleted % 3 === 0) {
          const rReload = await measure(async () => {
            await cdp.send("Page.reload");
            for (let i = 0; i < 300; i++) {
              const ready = await cdp
                .eval(`document.readyState === "complete" && window.location.pathname === "/dashboard" && Boolean(Array.from(document.querySelectorAll('aside button, aside a')).find(x => x.textContent?.includes("My Courses")))`)
                .catch(() => false);
              if (ready) break;
              await sleep(50);
            }
          }, 200);
          recordRun("RELOAD /dashboard", rReload);
        }

        // 5. Periodic background/foreground tab switch + short idle every 4 cycles
        if (cyclesCompleted % 4 === 1) {
          const bgTab = await cdp.send("Target.createTarget", { url: "about:blank" });
          await cdp.send("Target.activateTarget", { targetId: bgTab.targetId });
          await sleep(12000); // Simulate background tab + idle interval (triggers visibilitychange -> hidden + telemetry beacon)
          await cdp.send("Target.activateTarget", { targetId: ctx.targetId });
          await cdp.send("Target.closeTarget", { targetId: bgTab.targetId }).catch(() => {});
          await sleep(1500);
        }

        // 6. Periodic logout -> admin switch every 5 cycles
        if (cyclesCompleted % 5 === 4) {
          await logoutViaSidebar(cdp);
          await loginWithForm(
            cdp,
            baseUrl,
            creds.adminEmail,
            creds.adminPassword,
            "/admin",
            `Boolean(document.querySelector('aside')) && (document.body.innerText || "").includes("Subscriptions & Revenue")`
          );
          roleIsAdmin = true;
        }
      } else {
        const adminTargets = [
          ["Users", "/admin/users"],
          ["Colleges", "/admin/colleges"],
          ["Courses", "/admin/courses"],
          ["Subscriptions & Revenue", "/admin/subscriptions"],
          ["Overview", "/admin"],
        ];
        for (const [label, p] of adminTargets) {
          const r = await measure(() => clickSidebarAndWait(cdp, label, p), 140);
          recordRun(`ADMIN ${p}`, r);
        }
        await logoutViaSidebar(cdp);
        await loginWithForm(
          cdp,
          baseUrl,
          creds.studentEmail,
          creds.studentPassword,
          "/dashboard",
          `Boolean(document.querySelector('aside')) && (document.body.innerText || "").includes("My Courses")`
        );
        roleIsAdmin = false;
      }

      cyclesCompleted++;
      if (cyclesCompleted % 5 === 0) {
        const checkpoint = await sampleDiagnostics(`checkpoint_cycle_${cyclesCompleted}`);
        console.log(
          `[Endurance] elapsed=${Math.round((Date.now() - startTimeMs) / 1000)}s transitions=${transitions.length} heap=${checkpoint.jsHeapUsedMb}MB dom=${checkpoint.domElementsCount} listeners=${checkpoint.cdpJsEventListeners}`
        );
        fs.mkdirSync(path.dirname(reportPath), { recursive: true });
        fs.writeFileSync(
          reportPath,
          JSON.stringify({ elapsedSec: Math.round((Date.now() - startTimeMs) / 1000), transitionsCount: transitions.length, snapshots, latestCheckpoint: checkpoint }, null, 2)
        );
      }

      // Brief idle period every 8 cycles to verify no runaway timers
      if (cyclesCompleted % 8 === 0) {
        await sleep(8000);
      }
    }

    const endSnap = await sampleDiagnostics("end_60m");
    snapshots.push(endSnap);
    console.log("SNAPSHOT end_60m:", JSON.stringify(endSnap));

    const splitBucket = (list) => ({
      count: list.length,
      firstVisualMedianMs: median(list.map((x) => x.firstVisualMs)),
      firstVisualP95Ms: percentile(list.map((x) => x.firstVisualMs), 95),
      usableMedianMs: median(list.map((x) => x.usableMs)),
      usableP95Ms: percentile(list.map((x) => x.usableMs), 95),
    });

    const third = Math.floor(transitions.length / 3);
    const startWindow = splitBucket(transitions.slice(0, third));
    const midWindow = splitBucket(transitions.slice(third, third * 2));
    const endWindow = splitBucket(transitions.slice(third * 2));
    const overall = splitBucket(transitions);

    const startHeap = snapshots[0].jsHeapUsedMb;
    const endHeap = endSnap.jsHeapUsedMb;
    const heapGrowthMb = Number((endHeap - startHeap).toFixed(2));
    const domGrowth = endSnap.domElementsCount - snapshots[0].domElementsCount;

    const finalReport = {
      durationMinutes: Number(((Date.now() - startTimeMs) / 60000).toFixed(2)),
      cyclesCompleted,
      totalTransitions: transitions.length,
      snapshots,
      windowStats: { startWindow, midWindow, endWindow, overall },
      heapGrowthMb,
      domGrowth,
      http500Count: http500List.length,
      http500Samples: [...new Set(http500List)],
      consoleErrorsCount: ctx.consoleErrors.length,
      consoleErrorSamples: ctx.consoleErrors.slice(0, 10),
      pageExceptionsCount: ctx.pageExceptions.length,
      pageExceptionSamples: ctx.pageExceptions.slice(0, 10),
    };

    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(reportPath, JSON.stringify(finalReport, null, 2));
    console.log("\nFINAL ENDURANCE SUMMARY:\n" + JSON.stringify(finalReport, null, 2));

    const failures = [];
    if (finalReport.durationMinutes < BUDGETS.enduranceBudgets.minDurationMinutes) {
      failures.push(`Duration ${finalReport.durationMinutes}m < ${BUDGETS.enduranceBudgets.minDurationMinutes}m`);
    }
    if (finalReport.totalTransitions < BUDGETS.enduranceBudgets.minTransitions) {
      failures.push(`Transitions ${finalReport.totalTransitions} < ${BUDGETS.enduranceBudgets.minTransitions}`);
    }
    if (heapGrowthMb > BUDGETS.enduranceBudgets.maxSustainedHeapGrowthMb) {
      failures.push(`Sustained GC heap growth ${heapGrowthMb}MB > ${BUDGETS.enduranceBudgets.maxSustainedHeapGrowthMb}MB`);
    }
    if (domGrowth > BUDGETS.enduranceBudgets.maxDomNodeGrowth) {
      failures.push(`DOM element growth ${domGrowth} > ${BUDGETS.enduranceBudgets.maxDomNodeGrowth}`);
    }
    if (finalReport.http500Count > BUDGETS.enduranceBudgets.maxHttp500s) {
      failures.push(`HTTP 500 errors detected: ${finalReport.http500Count}`);
    }
    if (finalReport.consoleErrorsCount + finalReport.pageExceptionsCount > BUDGETS.enduranceBudgets.maxConsoleErrors) {
      failures.push(`Console/page errors detected: ${finalReport.consoleErrorsCount + finalReport.pageExceptionsCount}`);
    }
    if (failures.length) {
      console.error("\nENDURANCE FAILURE:\n - " + failures.join("\n - "));
      process.exit(1);
    }
    console.log("60-MINUTE ENDURANCE TEST PASSED.");
  } finally {
    ctx.cleanup();
  }
}

const args = parseArgs();
if (args.mode === "endurance") {
  runEnduranceMode(args.minutes).catch((e) => {
    console.error("ENDURANCE CRASH:", e);
    process.exit(1);
  });
} else {
  runFastMode().catch((e) => {
    console.error("PERFORMANCE BENCHMARK CRASH:", e);
    process.exit(1);
  });
}
