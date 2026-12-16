/**
 * Codexa AI — Screen Mentor Phase 2.3 Secret Redactor
 * Identifies, masks, and redacts sensitive credentials, tokens, connection strings,
 * and personal information locally before any data leaves the student's browser.
 */

import { RedactedSecret, SensitiveDataType, BoundingBox } from "./types";

interface SecretPattern {
  type: SensitiveDataType;
  regex: RegExp;
  placeholder: string;
}

const SECRET_PATTERNS: SecretPattern[] = [
  // Google / Gemini API Keys (starts with AIza)
  {
    type: "API_KEY",
    regex: /\bAIza[0-9A-Za-z\-_]{35}\b/g,
    placeholder: "[REDACTED_GOOGLE_API_KEY]",
  },
  // OpenAI / Anthropic / Generic sk- keys
  {
    type: "API_KEY",
    regex: /\b(?:sk-[a-zA-Z0-9_-]{20,}|sk-ant-[a-zA-Z0-9_-]{20,})\b/g,
    placeholder: "[REDACTED_AI_API_KEY]",
  },
  // GitHub Tokens
  {
    type: "API_KEY",
    regex: /\b(?:ghp_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{60,})\b/g,
    placeholder: "[REDACTED_GITHUB_TOKEN]",
  },
  // Razorpay API Keys
  {
    type: "API_KEY",
    regex: /\brzp_(?:test|live)_[0-9a-zA-Z]{14}\b/g,
    placeholder: "[REDACTED_RAZORPAY_KEY]",
  },
  // AWS Access Keys
  {
    type: "API_KEY",
    regex: /\bAKIA[0-9A-Z]{16}\b/g,
    placeholder: "[REDACTED_AWS_KEY]",
  },
  // JSON Web Tokens (JWT)
  {
    type: "BEARER_TOKEN",
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
    placeholder: "[REDACTED_JWT_TOKEN]",
  },
  // Database Connection Strings (Postgres, Mongo, MySQL, Redis)
  {
    type: "CONNECTION_STRING",
    regex: /\b(?:postgres(?:ql)?|mongodb(?:\+srv)?|mysql|redis):\/\/[^\s"'`]+\b/gi,
    placeholder: "[REDACTED_DB_CONNECTION_STRING]",
  },
  // RSA / Private Keys
  {
    type: "PRIVATE_KEY",
    regex: /-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----[\s\S]*?-----END\s+(?:RSA\s+)?PRIVATE\s+KEY-----/gi,
    placeholder: "[REDACTED_PRIVATE_KEY]",
  },
  // Bearer Tokens (JWT / Auth tokens)
  {
    type: "BEARER_TOKEN",
    regex: /\bBearer\s+[A-Za-z0-9\-_\.]+\b/gi,
    placeholder: "[REDACTED_BEARER_TOKEN]",
  },
  // Passwords or secrets in code / env declarations: password = "..." or "secret": "..."
  {
    type: "PASSWORD",
    regex: /(?:password|secret|passwd|apiKey|api_secret|auth_token)\s*(?::=|=|\:)\s*["']([^"']{4,})["']/gi,
    placeholder: "[REDACTED_PASSWORD]",
  },
  // Email Addresses
  {
    type: "EMAIL_ADDRESS",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
    placeholder: "[REDACTED_EMAIL]",
  },
];

/**
 * Scans a text string for sensitive patterns and replaces them with safe placeholders.
 * Returns the sanitized string and a structured list of detected secrets.
 */
export function redactSensitiveText(input: string): {
  redactedText: string;
  secrets: RedactedSecret[];
} {
  if (!input || typeof input !== "string") {
    return { redactedText: "", secrets: [] };
  }

  let sanitized = input;
  const detected: RedactedSecret[] = [];

  for (const pattern of SECRET_PATTERNS) {
    // Reset regex state
    pattern.regex.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = pattern.regex.exec(input)) !== null) {
      const matchedString = match[0];
      const matchIndex = match.index;

      // Extract a short context line snippet
      const lineStart = Math.max(0, input.lastIndexOf("\n", matchIndex) + 1);
      const lineEnd = input.indexOf("\n", matchIndex + matchedString.length);
      const lineSnippet = input.slice(
        lineStart,
        lineEnd !== -1 ? lineEnd : input.length
      ).trim();

      detected.push({
        type: pattern.type,
        maskedPlaceholder: pattern.placeholder,
        originalLength: matchedString.length,
        lineSnippet: lineSnippet.replace(pattern.regex, pattern.placeholder),
      });
    }

    // Replace all instances of this pattern
    sanitized = sanitized.replace(pattern.regex, pattern.placeholder);
  }

  return {
    redactedText: sanitized,
    secrets: detected,
  };
}

/**
 * Paints black-out redaction bars on the canvas context over bounding boxes
 * where sensitive secrets or credentials were identified.
 */
export function applyVisualRedaction(
  ctx: CanvasRenderingContext2D,
  boxes: BoundingBox[]
): void {
  if (!ctx || !boxes || boxes.length === 0) return;

  ctx.save();
  ctx.fillStyle = "#000000";
  ctx.strokeStyle = "#E11D48";
  ctx.lineWidth = 2;

  for (const box of boxes) {
    // Add 4px padding around the detected area
    const pad = 4;
    const x = Math.max(0, box.x - pad);
    const y = Math.max(0, box.y - pad);
    const w = box.width + pad * 2;
    const h = box.height + pad * 2;

    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Draw small redaction badge text
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 9px monospace";
    ctx.fillText("■ REDACTED ■", x + 4, y + Math.min(h - 4, 11));
    ctx.fillStyle = "#000000";
  }

  ctx.restore();
}
