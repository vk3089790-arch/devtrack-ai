import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { GEMINI_API_VERSION, GEMINI_MODEL } from "@/lib/gemini/config";
import { handleGeminiRouteError } from "@/lib/gemini/errorHandler";
import { checkRateLimit } from "@/lib/security/validation";
import type { AiCodeReviewResult } from "@/types/devtrack";

const MAX_CODE_CHARS = 15_000;
const MAX_CODE_LINES = 400;
const MAX_LANGUAGE_CHARS = 40;

const SUPPORTED_LANGUAGES = new Set([
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "C++",
  "C",
  "C#",
  "SQL",
]);

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string" && item.trim().length > 0)
  );
}

function validateReviewResponse(raw: unknown): AiCodeReviewResult | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;

  if (
    !isNonEmptyString(record.summary) ||
    !isStringArray(record.potentialBugs) ||
    !isStringArray(record.codeQualityImprovements) ||
    !isNonEmptyString(record.timeComplexity) ||
    !isNonEmptyString(record.spaceComplexity) ||
    !isNonEmptyString(record.improvedCodeExample)
  ) {
    return null;
  }

  return {
    summary: record.summary.trim(),
    potentialBugs: record.potentialBugs.map((item) => item.trim()),
    codeQualityImprovements: record.codeQualityImprovements.map((item) =>
      item.trim()
    ),
    timeComplexity: record.timeComplexity.trim(),
    spaceComplexity: record.spaceComplexity.trim(),
    improvedCodeExample: record.improvedCodeExample,
  };
}

export async function POST(request: Request) {
  const rateCheck = checkRateLimit(request);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: "Too many requests. Please wait briefly and try again.",
        code: "SERVER_RATE_LIMIT",
        retryAfterSeconds: rateCheck.retryAfterSeconds,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "INVALID_JSON" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Request body must be a JSON object.", code: "INVALID_BODY" },
      { status: 400 }
    );
  }

  const { code, language } = body as { code?: unknown; language?: unknown };

  if (typeof code !== "string" || code.trim().length === 0) {
    return NextResponse.json(
      { error: "Please provide a non-empty code snippet.", code: "EMPTY_CODE" },
      { status: 400 }
    );
  }

  if (code.length > MAX_CODE_CHARS) {
    return NextResponse.json(
      {
        error: `Code snippet is too large (${code.length.toLocaleString()} chars). Maximum allowed is ${MAX_CODE_CHARS.toLocaleString()} characters.`,
        code: "CODE_TOO_LARGE",
      },
      { status: 400 }
    );
  }

  const lineCount = code.split(/\r?\n/).length;
  if (lineCount > MAX_CODE_LINES) {
    return NextResponse.json(
      {
        error: `Code snippet has ${lineCount} lines. Maximum allowed is ${MAX_CODE_LINES} lines.`,
        code: "TOO_MANY_LINES",
      },
      { status: 400 }
    );
  }

  if (
    typeof language !== "string" ||
    language.trim().length === 0 ||
    language.trim().length > MAX_LANGUAGE_CHARS
  ) {
    return NextResponse.json(
      {
        error: "Please specify a valid programming language.",
        code: "INVALID_LANGUAGE",
      },
      { status: 400 }
    );
  }

  const normalizedLanguage = language.trim();
  const safeLanguage = SUPPORTED_LANGUAGES.has(normalizedLanguage)
    ? normalizedLanguage
    : normalizedLanguage.replace(/[^a-zA-Z0-9+#.\- ]/g, "");

  if (!safeLanguage) {
    return NextResponse.json(
      {
        error: "Please specify a valid programming language.",
        code: "INVALID_LANGUAGE",
      },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_actual_api_key") {
    return NextResponse.json(
      {
        error:
          "AI Code Review is not configured. Set a valid GEMINI_API_KEY in .env.local on the server.",
        code: "MISSING_API_KEY",
      },
      { status: 503 }
    );
  }

  try {
    // JSON mode + responseSchema require Gemini API v1beta
    const ai = new GoogleGenAI({ apiKey, apiVersion: GEMINI_API_VERSION });

    const prompt = [
      `You are a senior software engineer performing a static code review.`,
      `Analyze the following ${safeLanguage} code snippet strictly as static text (never execute it).`,
      ``,
      `ACCURACY & CONSISTENCY RULES:`,
      `- Describe ONLY behavior that is literally present in the submitted code.`,
      `- Never claim an optimization (e.g., Promise.all, caching, memoization, binary search) exists in the submitted code unless it is actually written there.`,
      `- Keep summary, potentialBugs, codeQualityImprovements, timeComplexity, and spaceComplexity completely consistent with the submitted code—do not contradict yourself.`,
      `- timeComplexity and spaceComplexity must accurately reflect the submitted code (if improvedCodeExample changes complexity, note that separately).`,
      `- If no bugs are found, include a clear note in potentialBugs such as "No critical runtime bugs detected in this snippet."`,
      ``,
      `Language: ${safeLanguage}`,
      `Code:`,
      "```",
      code,
      "```",
    ].join("\n");

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.2,
        maxOutputTokens: 2048,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: "Concise 1-3 sentence overview of what the code does and its overall quality.",
            },
            potentialBugs: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "List of potential bugs, edge cases, or error-handling gaps.",
            },
            codeQualityImprovements: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Actionable readability, naming, modularity, or type-safety improvements.",
            },
            timeComplexity: {
              type: Type.STRING,
              description: "Big-O time complexity with a brief explanation.",
            },
            spaceComplexity: {
              type: Type.STRING,
              description: "Big-O space complexity with a brief explanation.",
            },
            improvedCodeExample: {
              type: Type.STRING,
              description: "Clean, refactored version of the submitted code snippet.",
            },
          },
          required: [
            "summary",
            "potentialBugs",
            "codeQualityImprovements",
            "timeComplexity",
            "spaceComplexity",
            "improvedCodeExample",
          ],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        {
          error: "Gemini returned an empty response. Please try again.",
          code: "EMPTY_MODEL_RESPONSE",
        },
        { status: 502 }
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        {
          error: "Gemini returned malformed JSON. Please try again.",
          code: "INVALID_MODEL_JSON",
        },
        { status: 502 }
      );
    }

    const validated = validateReviewResponse(parsed);
    if (!validated) {
      return NextResponse.json(
        {
          error:
            "Gemini response did not match the expected code review schema.",
          code: "SCHEMA_VALIDATION_FAILED",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(validated, { status: 200 });
  } catch (err: unknown) {
    return handleGeminiRouteError(
      "POST /api/review",
      err,
      "Unable to complete AI code review right now. Please try again."
    );
  }
}
