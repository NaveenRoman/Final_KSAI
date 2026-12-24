import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");

const envPath = path.join(root, ".env");
if (!process.env.GEMINI_API_KEY && fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
        const m = line.match(/^GEMINI_API_KEY=(.*)$/);
        if (m) {
            process.env.GEMINI_API_KEY = m[1].trim().replace(/^["']|["']$/g, "");
            break;
        }
    }
}

const {
    buildDictatorGenerationPrompt,
    normalizeAndValidateDictatorPlan,
    parseDictatorAiJson,
    resolveDictatorMode,
} = await import(new URL("../../src/lib/ai/dictator-modes.ts", import.meta.url).href);

const MODEL = "gemini-3.1-flash-lite";
const TOPIC = "Java Queue";

const switchSequence = [
    ["beginner", "1"],
    ["intermediate", "1"],
    ["advanced", "2"],
    ["beginner", "3"],
];

console.log("\n=== Mid-Session Switching Verification (Live Gemini + javac) ===");
const seenCodes = new Set();
let prevProgramId = "";

for (const [category, practiceLevel] of switchSequence) {
    const mode = resolveDictatorMode({ studentCategory: category, practiceLevel });
    const prompt = buildDictatorGenerationPrompt({
        language: "java",
        project: TOPIC,
        mode,
        activeFileName: "Main.java",
    });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
    let res = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
        res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                systemInstruction: {
                    parts: [{
                        text: "You are Codenthra AI Dictator inside KnowledgeStream AI. Output ONLY valid JSON matching the requested schema.",
                    }],
                },
                contents: [{ role: "user", parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.35,
                    maxOutputTokens: 4000,
                    responseMimeType: "application/json",
                },
            }),
            signal: AbortSignal.timeout(25000),
        });
        if (res.ok || attempt === 2) break;
        console.log(`  RETRY ${mode.modeKey} (transient HTTP ${res.status})`);
        await new Promise((r) => setTimeout(r, 800));
    }
    assert.equal(res.ok, true, `HTTP ${res.status} for ${mode.modeKey}`);
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = parseDictatorAiJson(rawText);
    const validated = normalizeAndValidateDictatorPlan(parsed, mode, "java", TOPIC);
    assert.equal(validated.valid, true, `${mode.modeKey}: ${validated.reason}`);

    const plan = validated.plan;
    assert.equal(plan.modeKey, mode.modeKey);
    assert.notEqual(plan.programId, prevProgramId, "Program ID must change on switch");
    assert.ok(plan.steps.length >= 2, `Expected >=2 steps, got ${plan.steps.length}`);

    const finalCode = plan.steps[plan.steps.length - 1].code;
    const lineCount = finalCode.split("\n").length;
    assert.ok(lineCount >= 5, `Expected multi-line formatted code for ${mode.modeKey}, got ${lineCount} line(s)`);
    assert.ok(!seenCodes.has(finalCode), `Stale duplicate code for ${mode.modeKey}`);
    seenCodes.add(finalCode);
    prevProgramId = plan.programId;

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `ksai-switch-${mode.modeKey}-`));
    try {
        const javaFile = path.join(tmpDir, "Main.java");
        fs.writeFileSync(javaFile, finalCode, "utf8");
        execFileSync("javac", [javaFile], { cwd: tmpDir, stdio: "pipe", timeout: 15000 });
        execFileSync("java", ["-cp", tmpDir, "Main"], { cwd: tmpDir, stdio: "pipe", timeout: 10000 });
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }

    console.log(`  PASS  switch -> ${mode.modeKey.padEnd(15)} steps=${plan.steps.length} lines=${String(lineCount).padStart(2)} programId=${plan.programId} javac=OK run=OK`);
}

console.log("\nMid-session switch verification: 4/4 passed with multi-line code, unique content, and zero stale state.\n");
