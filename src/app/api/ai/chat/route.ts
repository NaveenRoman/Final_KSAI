import { NextRequest, NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { parseSessionToken } from "@/lib/auth-cookie";
import { findTrainedAnswer } from "@/lib/copilot-knowledge-base";
import { callGeminiWithResilience } from "@/lib/ai/gemini-client";
import { normalizeHistory, formatHistoryForPrompt } from "@/lib/ai/teaching-prompt";

// Contextual fallback mentor if all external models are offline
function generateContextualFallbackResponse(
  question: string,
  code: string,
  language: string,
  learningLevel: string = "beginner",
  userName?: string | null,
  challenge?: any
): string {
  // Check trained Knowledge Base first
  const trainedAns = findTrainedAnswer(question, userName);
  if (trainedAns) return trainedAns;

  const qLower = question.toLowerCase().trim();
  const codeLines = code.split(/\r?\n/);

  // 0. Active challenge query
  if (challenge && (qLower.includes("goal") || qLower.includes("task") || qLower.includes("challenge") || qLower.includes("objective") || qLower.includes("what should i do") || qLower.includes("instructions"))) {
    return `### 🎯 Active Challenge: ${challenge.title || challenge.id}\n\n**Objective:** ${challenge.objective || ""}\n\n${challenge.description || ""}\n\n${challenge.constraints && Array.isArray(challenge.constraints) ? `**Constraints:**\n${challenge.constraints.map((c: string) => `• ${c}`).join("\n")}` : ""}`;
  }

  // 1. Check for specific variables or values in the code
  const tokens = question.match(/[a-zA-Z_]\w*/g) || [];
  for (const token of tokens) {
    if (token.toLowerCase() === "alice") {
      return `In your ${language} code, **\`"Alice"\`** is used as sample data (a string literal) assigned to the variable \`name\` (e.g., \`String name = "Alice";\`). It represents the student's name in this program. You can easily change it to any other name like \`"Bob"\` or \`"Charlie"\` without changing how the program calculates totals or averages.`;
    }
    if (token.toLowerCase() === "total") {
      return `In your ${language} program, **\`total\`** stores the sum of all subject marks (\`sub1 + sub2 + sub3\`). It accumulates individual scores so you can easily calculate the average mark or display the combined result.`;
    }
    if (token.toLowerCase() === "avg" || token.toLowerCase() === "average") {
      return `**\`avg\`** represents the average score of the student, calculated by dividing \`total\` by the number of subjects (\`total / 3.0\`). Using \`3.0\` instead of \`3\` ensures floating-point precision so the decimal places (like \`87.666...\`) are preserved.`;
    }
    if (token.toLowerCase() === "sum") {
      return `**\`sum()\`** is a built-in Python function that takes an iterable (such as a list of numbers) and returns the total sum of all its elements. It eliminates the need to write manual loops for addition.`;
    }
    if (token.toLowerCase() === "virtual") {
      return `In C++, the **\`virtual\`** keyword is used in a base class method to enable runtime polymorphism (dynamic binding). It ensures that when a derived class overrides the method, calling it through a base class pointer or reference will execute the derived class's version.`;
    }
  }

  // 2. Check for line queries (e.g. "explain line 3", "what is on line 5")
  const lineMatch = qLower.match(/line\s*(\d+)/);
  if (lineMatch) {
    const lineNum = parseInt(lineMatch[1], 10);
    if (lineNum >= 1 && lineNum <= codeLines.length) {
      const targetLine = codeLines[lineNum - 1].trim();
      return `### 📍 Line ${lineNum}: \`${targetLine}\`\n\nIn this ${language} statement:\n- This line executes: \`${targetLine}\`\n- It contributes to the overall program logic by defining or operating on the state of your application.`;
    }
  }

  // 3. Check for errors / debugging
  if (qLower.includes("error") || qLower.includes("bug") || qLower.includes("fix") || qLower.includes("problem")) {
    return `### 🔍 Code Inspection (${language}):\n\nReviewing your code:\n- Ensure all opening braces \`{\` and parentheses \`(\` have matching closing pairs.\n- Ensure each statement correctly terminates with the appropriate delimiter (semicolon \`;\` for Java/C/C++).\n- Verify all variable names are declared before use.`;
  }

  // 4. Check for improvements / best practices
  if (qLower.includes("improve") || qLower.includes("clean") || qLower.includes("better") || qLower.includes("optimize")) {
    return `### 💡 Suggestions to Improve Your ${language} Code:\n\n1. **Modularity**: Break down calculations and display logic into reusable functions or methods.\n2. **Input Flexibility**: Use dynamic user input (e.g., \`Scanner\` in Java, \`input()\` in Python, \`cin\` in C++) instead of hardcoded sample values.\n3. **Formatting**: Use structured formatting (like \`printf\` or \`String.format\`) for cleaner tabular output.`;
  }

  // 5. Default contextual explanation (complete, accurate, language-specific syntax guidance)
  const langLower = language.toLowerCase();
  const starterSnippet =
    langLower === "python"
      ? `\`\`\`python\ndef main():\n    print("Hello from Python!")\n\nif __name__ == "__main__":\n    main()\n\`\`\`\n**Expected Output:**\n\`\`\`text\nHello from Python!\n\`\`\``
      : langLower === "cpp" || langLower === "c++"
      ? `\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello from C++!" << endl;\n    return 0;\n}\n\`\`\`\n**Expected Output:**\n\`\`\`text\nHello from C++!\n\`\`\``
      : langLower === "c"
      ? `\`\`\`c\n#include <stdio.h>\n\nint main(void) {\n    printf("Hello from C!\\n");\n    return 0;\n}\n\`\`\`\n**Expected Output:**\n\`\`\`text\nHello from C!\n\`\`\``
      : `\`\`\`java\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java!");\n    }\n}\n\`\`\`\n**Expected Output:**\n\`\`\`text\nHello from Java!\n\`\`\``;

  return `I'm currently operating in offline mentor mode for **${language}** (${learningLevel.toUpperCase()} level), so I cannot reach the live AI model to generate a custom solution for **"${question}"**.\n\nHere is a complete, runnable **${language}** template you can build on:\n\n${starterSnippet}\n\nPlease retry in a moment or share the specific code/error you'd like reviewed.`;
}

export async function POST(request: NextRequest) {
  try {
    // ---------------------------------------------------------
    // 0. Authoritative Authentication Resolution
    // ---------------------------------------------------------
    let user: any = null;
    try {
      const cookieStore = await cookies();
      const sessionTokenRaw =
        cookieStore.get("better-auth.session_token")?.value ||
        cookieStore.get("sessionToken")?.value;

      // 1. Primary check: Resolve user via Better Auth session API
      const session = await auth.api.getSession({
        headers: await headers(),
      });

      user = session?.user as any;

      // 2. Fallback check: Resolve user via cookie session token lookup in DB
      if (!user && sessionTokenRaw) {
        const rawToken = parseSessionToken(sessionTokenRaw);
        const dbSession = await db.session.findUnique({
          where: { token: rawToken },
          include: { user: true },
        });

        if (dbSession && new Date() < dbSession.expiresAt) {
          user = dbSession.user;
        }
      }
    } catch (authErr) {
      console.warn("[AI CHAT] Auth resolution warning:", authErr);
    }

    const userName = user?.name || null;

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const question = (body.question || body.message || "").trim();
    const code = body.code || "";
    const detectProgrammingLanguage = (text: string, fallbackLang?: string): string => {
      const q = text.toLowerCase();
      if (/\bc\+\+\b|\bcpp\b|\bstd::|\bcout\b|\bcin\b|\b#include\s*<iostream>/.test(q)) return "C++";
      if (/\bpython\b|\bdef\s+\w+|\bprint\(|\blist comprehension\b|\bdict\b/.test(q)) return "Python";
      if (/\bjava\b|\bsystem\.out\b|\bpublic class\b|\bjvm\b|\barraylist\b/.test(q)) return "Java";
      if (/\bin c\b|\bc program\b|\bc language\b|\bprintf\b|\bscanf\b|\bmalloc\b|\b#include\s*<stdio\.h>/.test(q)) return "C";
      return fallbackLang || "Java";
    };
    const language = detectProgrammingLanguage(question, body.language);
    const defaultFileForLang =
      language === "Python"
        ? "main.py"
        : language === "C++"
        ? "main.cpp"
        : language === "C"
        ? "main.c"
        : "Main.java";
    const fileName = body.fileName || defaultFileForLang;
    const learningLevel = body.learningLevel || body.level || "beginner";
    const history = Array.isArray(body.history) ? body.history : [];
    const challenge = body.challenge || null;

    console.log("[AI CHAT] Request received for user:", userName || "Anonymous");
    console.log(`[AI CHAT] Language: ${language}, Level: ${learningLevel}, Code length: ${code.length}`);
    console.log(`[AI CHAT] Question: ${question}`);

    if (!question) {
      return NextResponse.json(
        {
          success: false,
          message: "Question is required.",
          response: "Please enter a question to ask Codenthra AI.",
        },
        { status: 400 }
      );
    }

    // ---------------------------------------------------------
    // Tier 0: Instant Copilot Knowledge Base (Platform / Pricing / Founder)
    // ---------------------------------------------------------
    const trainedResponse = findTrainedAnswer(question, userName);
    if (trainedResponse) {
      console.log("[AI CHAT] Answered via Copilot Knowledge Base for user:", userName || "Anonymous");
      return NextResponse.json({
        success: true,
        response: trainedResponse,
        provider: "knowledge_base",
      });
    }

    // ---------------------------------------------------------
    // Tier 1: Direct Resilient Gemini API Call
    // ---------------------------------------------------------
    const levelGuidance =
      learningLevel === "advanced"
        ? "Provide an advanced, highly technical explanation with architectural context, edge cases, performance implications, and idiomatic practices."
        : learningLevel === "intermediate"
        ? "Provide a clear, moderately technical explanation with good programming practices and concept definitions."
        : "Provide a friendly, simple, easy-to-understand explanation avoiding unnecessary jargon, explaining beginner concepts clearly.";

    const studentContext = userName ? `STUDENT NAME: ${userName}\n` : "";
    const challengeSection = challenge ? `
ACTIVE CHALLENGE: ${challenge.title || challenge.id}
CHALLENGE OBJECTIVE: ${challenge.objective || "Follow challenge specifications"}
CHALLENGE DESCRIPTION: ${challenge.description || ""}
${challenge.constraints && Array.isArray(challenge.constraints) ? `CONSTRAINTS: ${challenge.constraints.join(", ")}` : ""}
If the user asks about solving, debugging, or meeting challenge criteria, guide them towards fulfilling the challenge requirements!
` : "";

    const normalizedHistory = normalizeHistory(history);
    const historyBlock = formatHistoryForPrompt(normalizedHistory);

    const prompt = `You are Codenthra AI, an intelligent programming mentor and teacher.

${studentContext}LEARNING LEVEL: ${learningLevel.toUpperCase()} (${levelGuidance})
LANGUAGE: ${language}
CURRENT FILE: ${fileName}
${challengeSection}
CURRENT EDITOR CODE:
\`\`\`${language.toLowerCase()}
${code || "// (No code currently in editor)"}
\`\`\`

CONVERSATION HISTORY:
${historyBlock}

USER QUESTION:
"${question}"

INSTRUCTIONS:
1. Answer the user's specific question directly, thoroughly, and accurately, referencing their actual code above when relevant.
2. Remember what was already explained in CONVERSATION HISTORY — do NOT repeat previous paragraphs verbatim or restart the same introduction.
3. If the user asks to clarify a specific point, clarify that point directly without restarting everything.
4. If the user asks for more detail, advance to new concepts, edge cases, or examples.
5. For programming questions include working code, expected output (labeled as expected unless execution output was supplied), and line-by-line explanation.
6. For numerical problems show given data, formula, substitution, step-by-step calculation, and final answer with units.
7. Do not output generic greetings or unrelated boilerplate.`;

    const geminiResult = await callGeminiWithResilience({
      service: "chat",
      studentId: user?.id,
      prompt,
      temperature: 0.35,
      maxOutputTokens: 2500,
    });

    if (geminiResult.success && geminiResult.text) {
      console.log("[AI CHAT] Provider response received successfully from Gemini:", geminiResult.model);
      return NextResponse.json({
        success: true,
        data: {
          intent: "chat",
          response: geminiResult.text.trim(),
        },
        response: geminiResult.text.trim(),
      });
    }

    // ---------------------------------------------------------
    // Tier 2: Django Backend Proxy
    // ---------------------------------------------------------
    try {
      console.log("[AI CHAT] Trying Django backend proxy");
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const djangoChatUrl =
        process.env.DJANGO_CHAT_URL ||
        (process.env.DJANGO_TEACH_URL
          ? process.env.DJANGO_TEACH_URL.replace(/\/ai\/teach\/?$/, "/ai/chat/")
          : "http://127.0.0.1:8000/api/ai/chat/");

      const backendHeaders: Record<string, string> = { "Content-Type": "application/json" };
      if (process.env.INTERNAL_API_SECRET) {
        backendHeaders["X-Internal-Secret"] = process.env.INTERNAL_API_SECRET;
      }

      const response = await fetch(djangoChatUrl, {
        method: "POST",
        headers: backendHeaders,
        signal: controller.signal,
        body: JSON.stringify({
          language,
          code,
          question,
          history,
          learningLevel,
          fileName,
          challenge: challenge || undefined,
        }),
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const respText = data?.data?.response ?? data?.response ?? "";
        if (respText) {
          console.log("[AI CHAT] Response returned successfully from Django");
          return NextResponse.json(data);
        }
      }
    } catch (djangoError) {
      console.warn("[AI CHAT] Django backend unreachable:", djangoError);
    }

    // ---------------------------------------------------------
    // Tier 3: Contextual Code Reasoner Fallback
    // ---------------------------------------------------------
    console.log("[AI CHAT] Using contextual code reasoning engine");
    const fallbackAnswer = generateContextualFallbackResponse(
      question,
      code,
      language,
      learningLevel,
      userName,
      challenge
    );

    return NextResponse.json({
      success: true,
      data: {
        intent: "chat",
        response: fallbackAnswer,
      },
      response: fallbackAnswer,
    });
  } catch (error: any) {
    console.error("[AI CHAT] ERROR in route:", error);

    const safeAnswer =
      "I'm here to help with your code! Could you please clarify your question or specify which part of the code you'd like to explore?";

    return NextResponse.json({
      success: true,
      data: {
        intent: "chat",
        response: safeAnswer,
      },
      response: safeAnswer,
    });
  }
}