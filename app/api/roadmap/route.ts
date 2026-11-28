import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import type { AiRoadmapResult, RoadmapWeek } from "@/types/devtrack";

const MAX_SKILLS_CHARS = 500;
const MAX_ROLE_CHARS = 100;
const ALLOWED_EXPERIENCE_LEVELS = new Set([
  "Beginner",
  "Intermediate",
  "Advanced",
]);

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isNonEmptyStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === "string" && item.trim().length > 0)
  );
}

function validateRoadmapWeeks(raw: unknown): RoadmapWeek[] | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const weeksRaw = (raw as { weeks?: unknown }).weeks;
  if (!Array.isArray(weeksRaw) || weeksRaw.length !== 4) {
    return null;
  }

  const validated: RoadmapWeek[] = [];

  for (let i = 0; i < weeksRaw.length; i++) {
    const item = weeksRaw[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return null;
    }

    const w = item as Record<string, unknown>;
    if (
      typeof w.weekNumber !== "number" ||
      !isNonEmptyString(w.title) ||
      !isNonEmptyStringArray(w.learningObjectives) ||
      !isNonEmptyStringArray(w.topicsToStudy) ||
      !isNonEmptyString(w.practicalTask) ||
      !isNonEmptyString(w.measurableOutcome)
    ) {
      return null;
    }

    validated.push({
      weekNumber: i + 1,
      title: w.title.trim(),
      learningObjectives: w.learningObjectives.map((s) => s.trim()),
      topicsToStudy: w.topicsToStudy.map((s) => s.trim()),
      practicalTask: w.practicalTask.trim(),
      measurableOutcome: w.measurableOutcome.trim(),
    });
  }

  return validated;
}

export async function POST(request: Request) {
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

  const { currentSkills, targetRole, experienceLevel, weeklyHours } =
    body as Record<string, unknown>;

  if (
    !isNonEmptyString(currentSkills) ||
    currentSkills.trim().length > MAX_SKILLS_CHARS
  ) {
    return NextResponse.json(
      {
        error: `Please provide your current skills (1–${MAX_SKILLS_CHARS} characters).`,
        code: "INVALID_SKILLS",
      },
      { status: 400 }
    );
  }

  if (
    !isNonEmptyString(targetRole) ||
    targetRole.trim().length > MAX_ROLE_CHARS
  ) {
    return NextResponse.json(
      {
        error: `Please provide a target role (1–${MAX_ROLE_CHARS} characters).`,
        code: "INVALID_ROLE",
      },
      { status: 400 }
    );
  }

  if (
    typeof experienceLevel !== "string" ||
    !ALLOWED_EXPERIENCE_LEVELS.has(experienceLevel)
  ) {
    return NextResponse.json(
      {
        error:
          "Experience level must be one of: Beginner, Intermediate, or Advanced.",
        code: "INVALID_EXPERIENCE_LEVEL",
      },
      { status: 400 }
    );
  }

  const parsedHours =
    typeof weeklyHours === "number" ? weeklyHours : Number(weeklyHours);
  if (
    !Number.isFinite(parsedHours) ||
    parsedHours < 1 ||
    parsedHours > 80
  ) {
    return NextResponse.json(
      {
        error: "Weekly learning hours must be between 1 and 80.",
        code: "INVALID_HOURS",
      },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_actual_api_key") {
    return NextResponse.json(
      {
        error:
          "AI Growth Roadmap is not configured. Set a valid GEMINI_API_KEY in .env.local on the server.",
        code: "MISSING_API_KEY",
      },
      { status: 503 }
    );
  }

  try {
    // JSON mode + responseSchema require Gemini API v1beta
    const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });

    const prompt = [
      `You are an engineering career mentor designing a practical, internship-ready 4-week learning roadmap.`,
      `Tailor the scope and depth to the developer's available weekly hours.`,
      ``,
      `Current Skills: ${currentSkills.trim()}`,
      `Target Role: ${targetRole.trim()}`,
      `Experience Level: ${experienceLevel}`,
      `Weekly Learning Hours: ${Math.round(parsedHours)} hours/week`,
      ``,
      `Generate exactly 4 weeks (weekNumber 1 through 4). Each week must include:`,
      `- title: concise theme for the week`,
      `- learningObjectives: 2-3 clear objectives`,
      `- topicsToStudy: 3-5 concrete technical topics`,
      `- practicalTask: one hands-on deliverable they can build or ship`,
      `- measurableOutcome: one concrete, verifiable outcome`,
    ].join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        temperature: 0.3,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            weeks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  weekNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  learningObjectives: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  topicsToStudy: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  practicalTask: { type: Type.STRING },
                  measurableOutcome: { type: Type.STRING },
                },
                required: [
                  "weekNumber",
                  "title",
                  "learningObjectives",
                  "topicsToStudy",
                  "practicalTask",
                  "measurableOutcome",
                ],
              },
            },
          },
          required: ["weeks"],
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

    const weeks = validateRoadmapWeeks(parsed);
    if (!weeks) {
      return NextResponse.json(
        {
          error: "Gemini response did not match the 4-week roadmap schema.",
          code: "SCHEMA_VALIDATION_FAILED",
        },
        { status: 502 }
      );
    }

    const result: AiRoadmapResult = {
      targetRole: targetRole.trim(),
      experienceLevel,
      weeklyHours: Math.round(parsedHours),
      weeks,
    };

    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to generate roadmap.";
    const isQuota =
      message.includes("429") ||
      message.toLowerCase().includes("quota") ||
      message.toLowerCase().includes("rate limit");
    const isAuth =
      message.includes("401") ||
      message.includes("403") ||
      message.toLowerCase().includes("api key");

    if (isQuota) {
      return NextResponse.json(
        {
          error: "Gemini API rate limit or quota exceeded. Please try again shortly.",
          code: "RATE_LIMIT",
        },
        { status: 429 }
      );
    }

    if (isAuth) {
      return NextResponse.json(
        {
          error:
            "Gemini API authentication failed. Verify GEMINI_API_KEY in .env.local.",
          code: "AUTH_ERROR",
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        error: "Unable to generate growth roadmap right now. Please try again.",
        code: "ROADMAP_FAILED",
      },
      { status: 502 }
    );
  }
}
