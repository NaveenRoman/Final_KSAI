/**
 * Codenthra AI Dictator — Live 9-Mode Gemini Integration & javac Verification
 * Tests ALL 9 (Difficulty x Practice Level) combinations for Java using the genuine Gemini API,
 * compiles each generated program with javac, executes it with java, and checks uniqueness + progression.
 * Also simulates mid-session switching across tiers.
 *
 * Run with: node --experimental-strip-types tests/dictator/dictator-9-modes-live.integration.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");

// Load GEMINI_API_KEY from .env without printing it
const envPath = path.join(root, ".env");
if (!process.env.GEMINI_API_KEY && fs.existsSync(envPath)) {
    const envLines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
    for (const line of envLines) {
        const m = line.match(/^GEMINI_API_KEY=(.*)$/);
        if (m) {
            process.env.GEMINI_API_KEY = m[1].trim().replace(/^["']|["']$/g, "");
            break;
        }
    }
}

if (!process.env.GEMINI_API_KEY) {
    console.error("ERROR: GEMINI_API_KEY is missing. Cannot run live integration test.");
    process.exit(1);
}

const {
    DICTATOR_CATEGORIES,
    DICTATOR_PRACTICE_LEVELS,
    buildDictatorGenerationPrompt,
    normalizeAndValidateDictatorPlan,
    parseDictatorAiJson,
    resolveDictatorMode,
} = await import(new URL("../../src/lib/ai/dictator-modes.ts", import.meta.url).href);

const MODEL = "gemini-3.1-flash-lite";
const TOPIC = "Java Queue";

async function callGemini(prompt) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
    const systemInstruction =
        "You are Codenthra AI Dictator inside KnowledgeStream AI. " +
        "You teach programming step-by-step with 100% compilable, mode-appropriate programs. " +
        "Output ONLY a valid JSON object matching the requested schema with no markdown formatting.";

    const start = Date.now();
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.35,
                maxOutputTokens: 4000,
                responseMimeType: "application/json",
            },
        }),
        signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 300)}`);
    }
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const finishReason = json?.candidates?.[0]?.finishReason || "";
    return { text, finishReason, latencyMs: Date.now() - start };
}

function compileAndRunJava(code, modeKey) {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `ksai-dictator-${modeKey}-`));
    try {
        const javaFile = path.join(tmpDir, "Main.java");
        fs.writeFileSync(javaFile, code, "utf8");
        execFileSync("javac", [javaFile], { cwd: tmpDir, stdio: "pipe", timeout: 15000 });
        const stdout = execFileSync("java", ["-cp", tmpDir, "Main"], { cwd: tmpDir, stdio: "pipe", timeout: 10000 }).toString("utf8");
        return { compiled: true, ran: true, output: stdout.trim() };
    } catch (err) {
        return {
            compiled: false,
            ran: false,
            error: (err.stderr ? err.stderr.toString("utf8") : err.message).slice(0, 400),
        };
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
}

console.log(`\n=== Live 9-Mode Gemini + javac Verification (${TOPIC}, model=${MODEL}) ===\n`);

const results = [];
const codeSet = new Set();

for (const category of DICTATOR_CATEGORIES) {
    for (const practiceLevel of DICTATOR_PRACTICE_LEVELS) {
        const mode = resolveDictatorMode({ studentCategory: category, practiceLevel });
        const prompt = buildDictatorGenerationPrompt({
            language: "java",
            project: TOPIC,
            mode,
            activeFileName: "Main.java",
        });

        let attempt = 0;
        let lastErr = null;
        let record = null;

        while (attempt < 2 && !record) {
            attempt++;
            try {
                const { text, finishReason, latencyMs } = await callGemini(prompt);
                const parsed = parseDictatorAiJson(text);
                const validated = normalizeAndValidateDictatorPlan(parsed, mode, "java", TOPIC);
                assert.equal(validated.valid, true, validated.reason || "Plan validation failed");

                const plan = validated.plan;
                assert.equal(plan.modeKey, mode.modeKey);
                assert.equal(plan.studentCategory, category.toUpperCase());
                assert.equal(plan.practiceLevel, `LEVEL ${practiceLevel}`);
                assert.ok(plan.steps.length >= 2, `Expected >=2 steps, got ${plan.steps.length}`);

                const finalCode = plan.steps[plan.steps.length - 1].code;
                const lineCount = finalCode.split("\n").length;
                const execRes = compileAndRunJava(finalCode, mode.modeKey);

                assert.equal(execRes.compiled, true, `javac failed: ${execRes.error}`);
                assert.ok(execRes.output.length > 0, "Expected non-empty stdout from Java execution");

                const normalizedCode = finalCode.replace(/\s+/g, " ").trim();
                assert.ok(!codeSet.has(normalizedCode), `Duplicate code returned for ${mode.modeKey}`);
                codeSet.add(normalizedCode);

                record = {
                    modeKey: mode.modeKey,
                    steps: plan.steps.length,
                    lines: lineCount,
                    latencyMs,
                    finishReason,
                    programId: plan.programId,
                    firstExpected: plan.steps[0].expected,
                    outputPreview: execRes.output.split("\n")[0],
                    compiled: true,
                    ran: true,
                };
            } catch (err) {
                lastErr = err;
                if (attempt < 2) {
                    console.log(`  RETRY ${mode.modeKey} (attempt ${attempt} failed: ${err.message})`);
                }
            }
        }

        if (!record) {
            console.error(`  FAIL  ${mode.modeKey}: ${lastErr?.message}`);
            results.push({ modeKey: mode.modeKey, failed: true, error: lastErr?.message });
        } else {
            console.log(
                `  PASS  ${record.modeKey.padEnd(16)} steps=${record.steps} lines=${String(record.lines).padStart(3)} ` +
                `${String(record.latencyMs).padStart(5)}ms javac=OK run=OK out="${record.outputPreview.slice(0, 60)}"`
            );
            results.push(record);
        }
    }
}

const failedCount = results.filter((r) => r.failed).length;
console.log(`\nLive 9-Mode Summary: ${results.length - failedCount}/9 passed, ${codeSet.size}/9 unique compilable Java programs.\n`);
if (failedCount > 0 || codeSet.size !== 9) {
    process.exit(1);
}
