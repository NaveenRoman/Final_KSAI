/**
 * Shared Live Teaching prompt builder, history normalizer, intent classifier,
 * and anti-repetition helpers for KnowledgeStream AI (Phase 1).
 *
 * Zero external runtime dependencies so it can be imported cleanly by Next.js
 * route handlers and transpiled directly by Node regression tests.
 */

export interface RawHistoryMessage {
  role?: string;
  sender?: string;
  content?: string;
  text?: string;
}

export interface NormalizedHistoryMessage {
  role: "user" | "model";
  content: string;
}

export type TeachingIntent =
  | "continuation"
  | "clarification"
  | "repeat_question"
  | "numerical"
  | "programming"
  | "visual"
  | "example"
  | "question"
  | "confused"
  | "reteach"
  | "live-teaching"
  | "conceptual";

export interface TeachPromptInput {
  course?: string;
  chapter?: string;
  topic?: string;
  content?: string;
  question?: string;
  mode?: string;
  askedQuestion?: string;
  studentAnswer?: string;
  answer?: string;
  history?: RawHistoryMessage[];
  learningMemory?: string;
  alreadyTaught?: string[];
}

export const LESSON_STAGES = [
  "Foundation",
  "Core Concepts",
  "Detailed Working",
  "Examples",
  "Advanced Understanding",
  "Applications",
  "Revision and Assessment",
] as const;

const MAX_HISTORY_TURNS = 16;
const MAX_HISTORY_CHARS_PER_MESSAGE = 3500;
const MAX_CONTENT_CHARS = 12000;

/**
 * Normalizes mixed history shapes (`{ role, content }` and `{ sender, text }`)
 * into a clean chronological array of `{ role: "user" | "model", content }`.
 */
export function normalizeHistory(
  rawHistory: unknown
): NormalizedHistoryMessage[] {
  if (!Array.isArray(rawHistory)) return [];

  const normalized: NormalizedHistoryMessage[] = [];
  for (const item of rawHistory) {
    if (!item || typeof item !== "object") continue;
    const msg = item as RawHistoryMessage;
    const rawRole = String(msg.role || msg.sender || "").toLowerCase().trim();
    const rawText = String(msg.content ?? msg.text ?? "").trim();
    if (!rawText) continue;

    let role: "user" | "model" | null = null;
    if (rawRole === "user" || rawRole === "student" || rawRole === "human") {
      role = "user";
    } else if (
      rawRole === "model" ||
      rawRole === "assistant" ||
      rawRole === "ai" ||
      rawRole === "teacher"
    ) {
      role = "model";
    }
    if (!role) continue;

    normalized.push({
      role,
      content:
        rawText.length > MAX_HISTORY_CHARS_PER_MESSAGE
          ? `${rawText.slice(0, MAX_HISTORY_CHARS_PER_MESSAGE)}\n...[truncated for context window]`
          : rawText,
    });
  }

  return normalized.slice(-MAX_HISTORY_TURNS);
}

/**
 * Normalizes text for lightweight lexical comparison (no external deps).
 */
function tokenize(text: string): Set<string> {
  const stopWords = new Set([
    "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
    "have", "has", "had", "not", "but", "you", "your", "can", "will", "what",
    "how", "why", "when", "where", "which", "about", "into", "their", "they",
    "them", "then", "than", "also", "more", "some", "such", "only", "very",
    "please", "tell", "give",
  ]);
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));
  return new Set(tokens);
}

export function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Extracts numbered list items or numbered headings from a previous AI reply
 * so clarification requests like "explain that second point again" can target
 * the exact point instead of restarting the entire lesson.
 */
export function extractNumberedPoints(text: string): Array<{ number: number; text: string }> {
  if (!text?.trim()) return [];
  const lines = text.split(/\r?\n/);
  const points: Array<{ number: number; text: string }> = [];
  let current: { number: number; text: string } | null = null;

  for (const line of lines) {
    const m = line.match(/^\s*(?:#{1,4}\s*)?(\d{1,2})[.)]\s+(.+)$/);
    if (m) {
      if (current) points.push({ number: current.number, text: current.text.trim() });
      current = { number: parseInt(m[1], 10), text: m[2].trim() };
    } else if (current && line.trim()) {
      if (/^#{1,4}\s+/.test(line.trim()) || /^---+$/.test(line.trim())) {
        points.push({ number: current.number, text: current.text.trim() });
        current = null;
      } else if (current.text.length < 400) {
        current.text += " " + line.trim();
      }
    } else if (current && !line.trim()) {
      points.push({ number: current.number, text: current.text.trim() });
      current = null;
    }
  }
  if (current) points.push({ number: current.number, text: current.text.trim() });
  return points;
}

const ORDINAL_MAP: Record<string, number> = {
  first: 1, "1st": 1, one: 1,
  second: 2, "2nd": 2, two: 2,
  third: 3, "3rd": 3, three: 3,
  fourth: 4, "4th": 4, four: 4,
  fifth: 5, "5th": 5, five: 5,
  sixth: 6, "6th": 6, six: 6,
  seventh: 7, "7th": 7, seven: 7,
  eighth: 8, "8th": 8, eight: 8,
};

/**
 * Extracts which point number (1-based) a clarification question references.
 */
export function extractReferencedPointNumber(question: string): number | null {
  const q = question.toLowerCase();
  const explicitNum = q.match(/\b(?:point|step|item|part|layer|number|#)\s*(\d{1,2})\b/);
  if (explicitNum) return parseInt(explicitNum[1], 10);

  const ordBefore = q.match(/\b(first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|sixth|6th|seventh|7th|eighth|8th)\s+(?:point|step|item|part|layer|one)\b/);
  if (ordBefore) return ORDINAL_MAP[ordBefore[1]] ?? null;

  const ordGeneric = q.match(/\b(?:that|the)\s+(first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|sixth|6th|seventh|7th|eighth|8th)\b/);
  if (ordGeneric) return ORDINAL_MAP[ordGeneric[1]] ?? null;

  return null;
}

/**
 * Classifies the student's current request using history context.
 */
export function classifyTeachingIntent(
  question: string,
  mode: string | undefined,
  history: NormalizedHistoryMessage[]
): TeachingIntent {
  const q = (question || "").trim().toLowerCase();
  const normMode = (mode || "chat").toLowerCase().trim();

  if (normMode === "reteach") return "reteach";
  if (normMode === "confused") return "confused";
  if (normMode === "visual") return "visual";
  if (normMode === "question") return "question";
  if (normMode === "example") return "example";
  if (normMode === "live-teaching") return "live-teaching";

  const hasHistory = history.some((m) => m.role === "model");

  // Clarification of a specific point or phrase (check before repeat/continuation)
  if (
    hasHistory &&
    (/\b(point|step|item|part|layer)\s*(\d{1,2}|first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th)\b/.test(q) ||
      /\b(first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th)\s+(point|step|item|part|layer|one)\b/.test(q) ||
      /\bwhat (?:do|did) you mean\b/.test(q) ||
      /\bexplain (?:that|this) (?:part|line|point|step|formula|again)\b/.test(q) ||
      /\bclarify\b/.test(q) ||
      /\bsimplify (?:that|this)\b/.test(q))
  ) {
    return "clarification";
  }

  // Continuation ("explain more", "go deeper", "continue", "next")
  if (
    hasHistory &&
    (/^(explain more|tell me more|more|continue|go on|next|go deeper|elaborate|elaborate more|keep going|give more details|more details|explain further|continue explaining)\b/.test(q) ||
      /\b(explain more|more details|go deeper|continue from|what comes next|next part)\b/.test(q))
  ) {
    return "continuation";
  }

  // Repeated question in the same lesson
  if (hasHistory && q.length >= 8) {
    const prevUserMessages = history.filter((m) => m.role === "user");
    const isRepeat = prevUserMessages.some((m) => {
      const prev = m.content.trim().toLowerCase();
      if (prev === q) return true;
      return jaccardSimilarity(prev, q) >= 0.85;
    });
    if (isRepeat) return "repeat_question";
  }

  // Numerical / calculation problem
  if (
    /\b(numerical|calculate|compute|solve|find the (?:value|current|voltage|resistance|power|energy|force|velocity|acceleration|time|pressure)|ohm'?s law.*(?:numerical|example|problem|calculate|find)|worked problem|formula.*example)\b/.test(q)
  ) {
    return "numerical";
  }

  // Programming / code implementation request
  if (
    /\b(program|code|implement|implementation|algorithm.*(?:code|program)|write a (?:c|c\+\+|java|python|javascript|function|program)|with (?:a |an )?(?:program|code|implementation)|binary search|linked list|sorting|syntax)\b/.test(q)
  ) {
    return "programming";
  }

  return "conceptual";
}

/**
 * Formats normalized conversation history for inclusion in the Gemini prompt.
 */
export function formatHistoryForPrompt(
  history: NormalizedHistoryMessage[]
): string {
  if (history.length === 0) {
    return "(No previous messages in this lesson yet.)";
  }
  return history
    .map((msg, idx) => {
      const speaker = msg.role === "user" ? "STUDENT" : "TEACHER (YOU)";
      return `[Turn ${idx + 1}] ${speaker}:\n${msg.content}`;
    })
    .join("\n\n");
}

/**
 * Extracts key headings/first lines already covered by the teacher to anchor
 * anti-repetition instructions cleanly without bloating the prompt.
 */
function summarizeAlreadyCovered(
  history: NormalizedHistoryMessage[],
  alreadyTaught?: string[]
): string {
  const bullets: string[] = [];
  if (Array.isArray(alreadyTaught)) {
    for (const item of alreadyTaught) {
      const clean = String(item || "").trim();
      if (clean) bullets.push(`- Unit already covered: ${clean}`);
    }
  }
  for (const msg of history) {
    if (msg.role !== "model") continue;
    const headings = msg.content
      .split(/\r?\n/)
      .filter((l) => /^#{1,4}\s+|^\d+[.)]\s+\*\*|^[-*]\s+\*\*/.test(l.trim()))
      .map((l) => l.trim().replace(/^#{1,4}\s+/, "").slice(0, 120))
      .slice(0, 12);
    if (headings.length > 0) {
      bullets.push(...headings.map((h) => `- Previously covered: ${h}`));
    } else {
      const opening = msg.content.trim().slice(0, 160).replace(/\s+/g, " ");
      if (opening) bullets.push(`- Previously explained (opening): "${opening}..."`);
    }
  }
  const unique = Array.from(new Set(bullets)).slice(-20);
  return unique.length > 0 ? unique.join("\n") : "(Nothing covered yet.)";
}

function getIntentInstructions(
  intent: TeachingIntent,
  question: string,
  history: NormalizedHistoryMessage[]
): string {
  const lastModelMsg = [...history].reverse().find((m) => m.role === "model");

  switch (intent) {
    case "clarification": {
      const pointNum = extractReferencedPointNumber(question);
      let targetedSnippet = "";
      if (lastModelMsg && pointNum !== null) {
        const points = extractNumberedPoints(lastModelMsg.content);
        const target = points.find((p) => p.number === pointNum);
        if (target) {
          targetedSnippet = `\nIDENTIFIED POINT #${pointNum} FROM YOUR PREVIOUS RESPONSE:\n"${target.text}"\n`;
        }
      }
      return `CLARIFICATION REQUEST — DO NOT RESTART THE ENTIRE LESSON:
The student is asking you to clarify a specific point/detail from your previous explanation.${targetedSnippet}
Instructions:
1. Focus STRICTLY on clarifying the requested point${pointNum ? ` (Point #${pointNum})` : ""} and closely related context.
2. Do NOT restart the full topic introduction or re-explain all the other points from the previous response.
3. Explain the requested point in simpler, clearer language using a fresh real-world analogy, a concrete mini-example (or small diagram/equation if appropriate), and step-by-step reasoning.
4. Highlight the most common misconception students have about this specific point.
5. Keep the transition natural and direct (no generic greeting).`;
    }

    case "continuation":
      return `CONTINUATION REQUEST — ADVANCE TO NEW MATERIAL ONLY:
The student asked to continue / learn more about the topic.
Instructions:
1. Do NOT restart the introduction or repeat definitions, analogies, or paragraphs you already gave in the conversation history above.
2. Briefly bridge from the last completed concept in 1 short sentence (e.g., "Building on what we just covered...").
3. Advance directly to the NEXT unfinished stage of the lesson progression:
   ${LESSON_STAGES.join(" → ")}
4. Add genuinely NEW depth: deeper internal mechanics, edge cases, comparisons/trade-offs, real-world engineering scenarios, worked examples, formulas, or exam/interview-relevant insights.
5. Avoid repeating the same conclusion or generic filler.`;

    case "repeat_question":
      return `REPEATED QUESTION — FRESH ANGLE, NO VERBATIM REPETITION:
The student has already asked a very similar question earlier in this lesson.
Instructions:
1. Briefly acknowledge in 1 sentence that you covered the core idea earlier, without lecturing them.
2. Do NOT repeat the same paragraphs, wording, or opening analogy from your previous answer.
3. Teach the topic from a genuinely DIFFERENT angle:
   - Go deeper into the internal mechanism / how it works step by step.
   - Give a NEW practical example, comparison table, diagram, or concrete case study.
   - Cover nuances, common misconceptions, or edge cases you did not mention before.
4. Conclude by asking if there is a specific part (by point number or term) they want clarified further.`;

    case "numerical":
      return `NUMERICAL / PROBLEM-SOLVING STRUCTURE:
Teach like a qualified engineering-college professor solving a problem on the board.
Include all relevant sections clearly:
1. **Concept & Brief Introduction** (concise definition of the governing principle/law, e.g., relationship between quantities).
2. **Given Data** (list every known value with SI units; state any standard assumption explicitly).
3. **Required Result** (state clearly what needs to be found).
4. **Formula** (state the formula clearly and define every symbol and its unit).
5. **Rearrangement & Substitution** (rearrange if needed, then substitute numerical values with units).
6. **Step-by-Step Calculation** (show every arithmetic step explicitly; never skip steps).
7. **Final Answer (with Units)** (clearly boxed/bolded final result with proper units).
8. **Explanation & Physical Meaning** (interpret what the answer means in practice, sanity-check it, and note common mistakes/unit traps).
9. Optionally add one quick variation or takeaway if it strengthens understanding.`;

    case "programming":
      return `PROGRAMMING & ALGORITHM TEACHING STRUCTURE:
Teach like a qualified engineering-college computer science professor.
Include all relevant sections thoroughly (adapt to the topic):
1. **Concept & Introduction** (what it is, why it exists, and preconditions/requirements).
2. **Core Idea / Algorithm & Complexity** (intuition, step-by-step logic, ASCII trace/diagram if helpful, time & space complexity).
3. **Syntax / Key Constructs** (important syntax patterns or method signatures).
4. **Complete Working Code Example** (clean, well-commented, self-contained runnable program in the requested or course language; verify logic carefully).
5. **Expected Output** (exact expected output for the sample input shown — note honestly that it is traced/expected output, not claimed to have been executed unless execution output was supplied).
6. **Line-by-Line Explanation** (walk through every important line/block and show a dry-run trace with concrete values!).
7. **Common Mistakes & Edge Cases** (off-by-one bugs, overflow, missing base/termination conditions, unsorted input, etc.).
8. **Practical Applications & Key Takeaways** (brief, grounded summary).`;

    case "visual":
      return `VISUAL EXPLANATION STRUCTURE:
The student wants a visual explanation.
1. Include a real, clear ASCII diagram, flow chart, layered architecture block diagram, or structured Markdown comparison table (not just a promise of a visual).
2. Immediately explain each node, layer, arrow, or row step by step in plain English.
3. Provide a concrete practical example mapping directly onto the diagram.
4. Explain key takeaways clearly.`;

    case "example":
      return `WORKED EXAMPLE STRUCTURE:
1. State the exact concept the example illustrates.
2. Present a complete, realistic, well-structured example (runnable code + expected output + dry-run for programming; full step-by-step calculation with units for numericals; concrete real-world system trace for theory).
3. Walk through every step of why it works.
4. Highlight common pitfalls or edge cases.`;

    case "question":
      return `KNOWLEDGE CHECK QUESTION MODE:
- Ask EXACTLY ONE thoughtful, understanding-focused question grounded in the current topic and conversation.
- Do NOT reveal the answer yet.
- Wait for the student to reply.`;

    case "confused":
    case "reteach":
      return `RETEACH / CONFUSION CLARIFICATION MODE:
The student wants the concept re-explained differently because it was unclear.
1. Do NOT repeat the previous explanation verbatim or recycle the same analogy.
2. Break the single core idea down from first principles using ultra-simple English.
3. Use a brand-new everyday real-world analogy.
4. Give a concrete, step-by-step mini-example (and a small diagram or 2–5 line code snippet if relevant).
5. Explain what usually confuses beginners about this topic.
6. End with ONE simple understanding check question (without revealing the answer).`;

    case "live-teaching":
      return `LIVE TEACHING UNIT DELIVERY:
You are teaching this specific lesson unit in real time like an expert engineering-college teacher.
1. Cover the ENTIRE provided source material thoroughly and sequentially — do NOT skip or compress numbered items, table rows, formulas, code blocks, callouts, or diagram nodes.
2. Do NOT restart the chapter introduction if earlier units were already taught (check PREVIOUSLY COVERED below).
3. For conceptual material: explain definition, clear simple-English explanation, step-by-step mechanism, components/functions, practical examples, real-world applications, and trade-offs where relevant.
4. For code blocks: walk through the logic line by line, explain why each part matters, trace the data/state, and state expected output.
5. For tables/lists: explain each row/item with real context — never read raw markdown pipe symbols.
6. For diagrams/flowcharts: explain each node, label, arrow direction, and data flow.
7. For exercises: clearly state objective, prerequisites, step-by-step instructions, and expected result.
8. Do NOT ask a checkpoint question inside the lecture unless the topic specifically calls for it (checkpoints are handled separately by the UI).`;

    case "conceptual":
    default:
      return `DETAILED CONCEPTUAL TEACHING STRUCTURE:
Teach like a qualified engineering-college teacher explaining the subject thoroughly to a student who wants genuine mastery.
Include all relevant sections (adapt naturally to the topic — do NOT force irrelevant sections):
1. **Topic Introduction** (why this topic matters in engineering/computing and where it fits).
2. **Clear Definition** (accurate, crisp textbook-grade definition).
3. **Detailed Explanation in Simple English** (build intuition first, then technical clarity).
4. **Step-by-Step Working / Mechanism / Architecture** (how it works internally, layer by layer or phase by phase).
5. **Important Components / Layers & Their Functions** (structured breakdown, with Markdown table or bullets).
6. **Diagrams or Structured Representations** (clean ASCII diagram / layered architecture / comparison table where helpful).
7. **Practical Examples** (concrete, relatable technical and everyday examples).
8. **Real-World Applications** (real systems/protocols/industries using this).
9. **Advantages and Disadvantages** (where relevant).
10. **Important Points & Conclusion** (exam-ready takeaways and brief wrap-up).

Do NOT artificially limit your response to 2 points or 2-4 short paragraphs. Give the full depth required for the student to genuinely understand the topic.`;
  }
}

/**
 * Builds the complete teaching prompt for Google Gemini with full history,
 * intent awareness, progressive lesson structure, anti-repetition guardrails,
 * and strict grounding rules.
 */
export function buildDetailedTeachingPrompt(body: TeachPromptInput): {
  prompt: string;
  systemInstruction: string;
  intent: TeachingIntent;
  normalizedHistory: NormalizedHistoryMessage[];
} {
  const course = (body.course || "Engineering & Computer Science").trim();
  const chapter = (body.chapter || "General").trim();
  const topic = (body.topic || chapter || "Core Concept").trim();
  const mode = (body.mode || "chat").trim();
  const question =
    (body.question || "").trim() ||
    (mode === "live-teaching"
      ? `Teach the section "${topic}" thoroughly and clearly.`
      : `Please explain ${topic} in detail.`);
  const lessonContent = (body.content || "").trim().slice(0, MAX_CONTENT_CHARS);
  const normalizedHistory = normalizeHistory(body.history);

  // Special JSON evaluation / resume-check modes remain strictly schema-bound
  if (mode === "resume-check") {
    return {
      intent: "conceptual",
      normalizedHistory,
      systemInstruction:
        "You are KnowledgeStream AI Live Teacher. Output ONLY a valid JSON object matching the requested schema.",
      prompt: `A student has returned to resume their ${course} course.
Create a short return-to-learning checkpoint.

CHAPTER: ${chapter}
RESUME POINT: ${topic}
${lessonContent ? `\nLESSON CONTEXT:\n${lessonContent.slice(0, 3000)}` : ""}

Respond ONLY with a JSON object in this exact schema:
{
  "recap": "2-3 short sentences summarizing what the student learned before reaching this resume topic.",
  "questions": [
    "Short question 1 testing previously learned material",
    "Short question 2 testing previously learned material"
  ]
}

Rules:
- Exactly 2 short questions.
- Test previously learned fundamentals, not future unreached topics.
- Do not include markdown code fences or conversational text outside the JSON object.`,
    };
  }

  if (mode === "evaluate" || mode === "evaluate-checkpoint") {
    return {
      intent: "question",
      normalizedHistory,
      systemInstruction:
        "You are Codenthra AI Teacher evaluating a student checkpoint answer. Output ONLY valid JSON without markdown code fences.",
      prompt: `Evaluate the student's answer to this checkpoint question.

COURSE: ${course}
CHAPTER: ${chapter}
TOPIC: ${topic}
LESSON CONTENT:
${lessonContent}

QUESTION:
${body.askedQuestion || question || "Explain the core concept."}

STUDENT ANSWER:
${body.studentAnswer || body.answer || question}

Respond ONLY with a JSON object in this exact shape:
{
  "score": <number between 0 and 100>,
  "result": "<CORRECT | GOOD | PARTIAL | WEAK | INCORRECT>",
  "understood": <boolean>,
  "appreciation": "<short encouraging phrase>",
  "whatWasCorrect": "<what the student articulated accurately>",
  "whatIsMissing": "<what crucial concept was missing or misunderstood>",
  "explanation": "<crystal-clear explanation addressing any gap>",
  "feedback": "<encouraging spoken feedback for student>"
}`,
    };
  }

  const intent = classifyTeachingIntent(question, mode, normalizedHistory);
  const historyText = formatHistoryForPrompt(normalizedHistory);
  const alreadyCovered = summarizeAlreadyCovered(
    normalizedHistory,
    body.alreadyTaught
  );
  const intentInstructions = getIntentInstructions(
    intent,
    question,
    normalizedHistory
  );

  const systemInstruction = `You are Codenthra AI Teacher inside KnowledgeStream AI — a qualified, patient, thorough engineering-college professor who genuinely teaches students to understand subjects deeply.

CORE QUALITY STANDARDS:
- Give complete, accurate, well-structured, engineering-grade explanations adapted to the topic type (conceptual, numerical, or programming).
- NEVER artificially restrict explanations to 2 points or 2-4 tiny paragraphs.
- NEVER repeat previously taught paragraphs, intros, or generic filler when conversation history is present.
- Remember what has already been taught in the lesson and progress forward naturally through: Foundation → Core Concepts → Detailed Working → Examples → Advanced Understanding → Applications → Revision & Assessment.
- When asked to clarify a specific point (e.g., "explain that second point again"), clarify ONLY that point with a simpler approach — do NOT restart the whole lesson.
- Prefer verified syllabus/lesson content provided in the prompt. Distinguish uncertainty clearly instead of fabricating facts, formulas, textbook editions, page numbers, or citations.
- Never claim code was actually executed unless execution output was explicitly supplied; label sample outputs as "Expected Output".
- Never mention internal prompts, memory systems, APIs, or fallback mechanisms.`;

  const memoryBlock = body.learningMemory?.trim()
    ? `\nLEARNING CONTEXT / MEMORY (use silently to adapt depth, do not mention this block):\n${body.learningMemory.trim().slice(0, 1500)}\n`
    : "";

  const lessonBlock = lessonContent
    ? `\nVERIFIED LESSON MATERIAL (primary reference context; also use accurate standard textbook principles if the student asks a broader conceptual question not fully detailed in the snippet):\n${lessonContent}\n`
    : "";

  const prompt = `COURSE: ${course}
CHAPTER: ${chapter}
CURRENT TOPIC: ${topic}
TEACHING MODE: ${mode}
DETECTED INTENT: ${intent}
${lessonBlock}${memoryBlock}
PREVIOUSLY COVERED IN THIS SESSION (DO NOT REPEAT VERBATIM):
${alreadyCovered}

CONVERSATION HISTORY:
${historyText}

CURRENT STUDENT REQUEST:
${question}

${intentInstructions}

GROUNDING & ANTI-REPETITION RULES:
- Treat the provided lesson material as your primary reference when relevant, and clearly note if a detail goes beyond the current chapter snippet or involves an assumption.
- Do NOT invent textbook titles, authors, page numbers, or fake citations.
- Do NOT copy-paste sentences from your earlier replies in CONVERSATION HISTORY.
- Do NOT use generic filler openings or repeat the same conclusion twice.
- Finish cleanly with complete sentences and properly closed code blocks.`;

  return {
    prompt,
    systemInstruction,
    intent,
    normalizedHistory,
  };
}

/**
 * Checks paragraph-level lexical overlap between a candidate response and prior
 * assistant responses. Useful for telemetry and automated anti-repetition tests.
 */
export function measureRepetitionOverlap(
  previousAssistantTexts: string[],
  candidateText: string
): { maxParagraphOverlap: number; repeatedParagraphs: number; totalParagraphs: number } {
  const prevParagraphs = previousAssistantTexts
    .flatMap((t) => t.split(/\n{2,}/))
    .map((p) => p.trim())
    .filter((p) => p.length >= 60);

  const candParagraphs = candidateText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 60);

  if (prevParagraphs.length === 0 || candParagraphs.length === 0) {
    return {
      maxParagraphOverlap: 0,
      repeatedParagraphs: 0,
      totalParagraphs: candParagraphs.length,
    };
  }

  let maxOverlap = 0;
  let repeated = 0;
  for (const cp of candParagraphs) {
    let best = 0;
    for (const pp of prevParagraphs) {
      const sim = jaccardSimilarity(cp, pp);
      if (sim > best) best = sim;
    }
    if (best > maxOverlap) maxOverlap = best;
    if (best >= 0.72) repeated++;
  }

  return {
    maxParagraphOverlap: Number(maxOverlap.toFixed(3)),
    repeatedParagraphs: repeated,
    totalParagraphs: candParagraphs.length,
  };
}
