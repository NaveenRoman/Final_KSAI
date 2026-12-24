/**
 * GENUINE LIVE PROVIDER INTEGRATION TEST (NOT A MOCK)
 *
 * Exercises scenarios A-H directly through buildDetailedTeachingPrompt()
 * against the configured live GEMINI_API_KEY endpoint.
 * Never logs or exposes API keys.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "../..");
const { default: ts } = await import(
  pathToFileURL(path.join(ROOT, "node_modules/typescript/lib/typescript.js")).href
);

function loadGeminiKey() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.length > 10) {
    return process.env.GEMINI_API_KEY.trim();
  }
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return "";
  const envText = fs.readFileSync(envPath, "utf8");
  const m = envText.match(/^GEMINI_API_KEY=(.*)$/m);
  return m ? m[1].trim().replace(/^["']|["']$/g, "") : "";
}

function transpileToTemp(relPath) {
  const src = fs.readFileSync(path.join(ROOT, relPath), "utf8");
  const compiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const tmpFile = path.join(
    os.tmpdir(),
    `ksai-teach-live-${path.basename(relPath, ".ts")}-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`
  );
  fs.writeFileSync(tmpFile, compiled, "utf8");
  return tmpFile;
}

const MODEL = process.env.GEMINI_TEACH_MODEL || "gemini-3.1-flash-lite";
const API_KEY = loadGeminiKey();

async function callLiveGemini({ prompt, systemInstruction }) {
  const maxAttempts = 2;
  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const t0 = Date.now();
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 30000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ac.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 4096 },
          }),
        }
      );
      clearTimeout(timer);
      const data = await res.json();
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error(`Gemini HTTP ${res.status}: ${data?.error?.message || "retryable"}`);
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        throw lastErr;
      }
      assert.equal(res.status, 200, `Gemini HTTP ${res.status}: ${data?.error?.message || "unknown"}`);
      const cand = data?.candidates?.[0];
      const parts = Array.isArray(cand?.content?.parts) ? cand.content.parts : [];
      const text = parts
        .filter((p) => !p?.thought && typeof p?.text === "string")
        .map((p) => p.text)
        .join("")
        .trim();
      return {
        text,
        ms: Date.now() - t0,
        attempt,
        finishReason: cand?.finishReason || "UNKNOWN",
        outputTokens: data?.usageMetadata?.candidatesTokenCount ?? null,
        thoughtsTokens: data?.usageMetadata?.thoughtsTokenCount ?? 0,
      };
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt < maxAttempts) {
        console.log(`    (retrying after attempt ${attempt} error: ${err.message})`);
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function run() {
  if (!API_KEY) {
    console.error("SKIP: GEMINI_API_KEY not configured.");
    process.exit(2);
  }

  console.log(`=== Genuine Live Provider Integration Suite (model=${MODEL}) ===`);
  const tmpMod = transpileToTemp("src/lib/ai/teaching-prompt.ts");
  const report = {};

  try {
    const tp = await import(pathToFileURL(tmpMod).href);

    async function ask(label, input) {
      const built = tp.buildDetailedTeachingPrompt(input);
      const res = await callLiveGemini(built);
      console.log(
        `  [${label}] intent=${built.intent} status=200 ms=${res.ms} finish=${res.finishReason} outTok=${res.outputTokens} chars=${res.text.length}`
      );
      assert.ok(res.finishReason === "STOP", `${label} truncated: ${res.finishReason}`);
      report[label] = {
        intent: built.intent,
        ms: res.ms,
        finishReason: res.finishReason,
        outputTokens: res.outputTokens,
        chars: res.text.length,
        preview: res.text.slice(0, 600),
        fullText: res.text,
      };
      return { built, res };
    }

    // Scenario A: Operating System
    const a = await ask("A_operating_system", {
      course: "Operating Systems",
      chapter: "Introduction to Operating Systems",
      topic: "Operating System",
      question: "Explain operating system",
      mode: "chat",
    });
    assert.ok(a.res.text.length >= 1800, `Scenario A too short: ${a.res.text.length}`);
    assert.match(a.res.text, /process|memory|file|hardware/i);
    assert.match(a.res.text, /windows|linux|macos|android/i);

    // Scenario B: TCP/IP Architecture
    const b = await ask("B_tcp_ip", {
      course: "Computer Networks",
      chapter: "Network Reference Models",
      topic: "TCP/IP Architecture",
      question: "Explain TCP/IP architecture",
      mode: "chat",
    });
    assert.ok(b.res.text.length >= 1800, `Scenario B too short: ${b.res.text.length}`);
    assert.match(b.res.text, /application/i);
    assert.match(b.res.text, /transport/i);
    assert.match(b.res.text, /internet/i);
    assert.match(b.res.text, /network access|link/i);
    assert.match(b.res.text, /http|tcp|udp|ip/i);

    // Scenario C: Binary Search with Program
    const c = await ask("C_binary_search_program", {
      course: "Data Structures and Algorithms",
      chapter: "Searching Algorithms",
      topic: "Binary Search",
      question: "Explain binary search with a program",
      mode: "chat",
    });
    assert.ok(c.res.text.length >= 1800, `Scenario C too short: ${c.res.text.length}`);
    assert.match(c.res.text, /```/, "Scenario C must include a code block");
    assert.match(c.res.text, /output/i, "Scenario C must include expected output");
    assert.match(c.res.text, /O\(\s*log\s*n\s*\)|log n|logarithmic/i, "Scenario C should mention O(log n)");
    assert.match(c.res.text, /mistake|off-by-one|sorted|overflow/i, "Scenario C should cover common mistakes");

    // Scenario D: Ohm's Law with Numerical Example
    const d = await ask("D_ohms_law_numerical", {
      course: "Basic Electrical Engineering",
      chapter: "DC Circuits",
      topic: "Ohm's Law",
      question: "Explain Ohm's law with a numerical example",
      mode: "chat",
    });
    assert.ok(d.res.text.length >= 1200, `Scenario D too short: ${d.res.text.length}`);
    assert.match(d.res.text, /given/i);
    assert.match(d.res.text, /formula/i);
    assert.match(d.res.text, /V\s*=\s*I\s*(?:\\times|\\cdot|[×*·])?\s*R/i);
    assert.match(d.res.text, /(volt|amp|ohm|Ω|V\b|A\b)/i);

    // Scenario E: "Explain more" after Scenario A
    const histA = [
      { role: "user", content: "Explain operating system" },
      { role: "model", content: a.res.text },
    ];
    const e = await ask("E_explain_more", {
      course: "Operating Systems",
      chapter: "Introduction to Operating Systems",
      topic: "Operating System",
      question: "Explain more",
      mode: "chat",
      history: histA,
    });
    assert.equal(e.built.intent, "continuation");
    const overlapE = tp.measureRepetitionOverlap([a.res.text], e.res.text);
    report.E_explain_more.repetition = overlapE;
    console.log(`    overlapE=${JSON.stringify(overlapE)}`);
    assert.equal(overlapE.repeatedParagraphs, 0, `Scenario E repeated paragraphs: ${JSON.stringify(overlapE)}`);
    assert.ok(e.res.text.length >= 1000, `Scenario E too short: ${e.res.text.length}`);

    // Scenario F: Same question twice
    const f = await ask("F_repeat_question", {
      course: "Operating Systems",
      chapter: "Introduction to Operating Systems",
      topic: "Operating System",
      question: "Explain operating system",
      mode: "chat",
      history: histA,
    });
    assert.equal(f.built.intent, "repeat_question");
    const overlapF = tp.measureRepetitionOverlap([a.res.text], f.res.text);
    report.F_repeat_question.repetition = overlapF;
    console.log(`    overlapF=${JSON.stringify(overlapF)}`);
    assert.equal(overlapF.repeatedParagraphs, 0, `Scenario F repeated paragraphs: ${JSON.stringify(overlapF)}`);

    // Scenario G: "Explain that second point again" after TCP/IP numbered points
    const histNumbered = [
      { role: "user", content: "What are the main functions of an operating system?" },
      {
        role: "model",
        content:
          "1. Process Management: Schedules CPU execution time across active programs and handles context switching.\n\n2. Memory Management: Tracks free and allocated RAM, maps virtual addresses to physical frames, and prevents one program from overwriting another.\n\n3. File System Management: Organizes data into files and directories on persistent disks.\n\n4. Device Management: Uses device drivers to coordinate I/O devices such as keyboards, printers, and network cards.",
      },
    ];
    const g = await ask("G_clarify_second_point", {
      course: "Operating Systems",
      chapter: "Introduction to Operating Systems",
      topic: "OS Functions",
      question: "Explain that second point again",
      mode: "chat",
      history: histNumbered,
    });
    assert.equal(g.built.intent, "clarification");
    assert.match(g.res.text, /memory/i, "Scenario G must clarify Memory Management (Point #2)");
    assert.doesNotMatch(g.res.text, /4\.\s+Device Management/i, "Scenario G must NOT restart the whole 4-point list");

    // Scenario H: Follow-up maintaining context
    const histC = [
      { role: "user", content: "Explain binary search with a program" },
      { role: "model", content: c.res.text },
    ];
    const h = await ask("H_follow_up_context", {
      course: "Data Structures and Algorithms",
      chapter: "Searching Algorithms",
      topic: "Binary Search",
      question: "What happens if the input array is not sorted before calling it?",
      mode: "chat",
      history: histC,
    });
    assert.match(h.res.text, /binary search|sort/i);
    assert.ok(h.res.text.length >= 600, `Scenario H too short: ${h.res.text.length}`);

    const outFile = path.join(os.tmpdir(), "ksai_live_teaching_evidence.json");
    fs.writeFileSync(outFile, JSON.stringify(report, null, 2), "utf8");
    console.log(`\nALL_8_LIVE_SCENARIOS_PASSED=true (evidence saved to ${outFile})`);
  } finally {
    try { fs.unlinkSync(tmpMod); } catch {}
  }
}

run().catch((err) => {
  console.error("LIVE TEACHING PROVIDER INTEGRATION FAILED:", err);
  process.exit(1);
});
