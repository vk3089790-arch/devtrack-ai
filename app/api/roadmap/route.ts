import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { GEMINI_API_VERSION, GEMINI_MODEL } from "@/lib/gemini/config";
import { handleGeminiRouteError } from "@/lib/gemini/errorHandler";
import { checkRateLimit } from "@/lib/security/validation";
import type {
  AiRoadmapResult,
  RoadmapDeveloperAnalysis,
  RoadmapGithubContext,
  RoadmapWeek,
} from "@/types/devtrack";

const MAX_SKILLS_CHARS = 500;
const MAX_ROLE_CHARS = 100;
const MAX_CONTEXT_REPOS = 8;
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

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string" && item.trim().length > 0)
  );
}

function sanitizeGithubContext(raw: unknown): RoadmapGithubContext | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const ctx = raw as Record<string, unknown>;
  if (!isNonEmptyString(ctx.username)) {
    return null;
  }

  const primaryLanguages = Array.isArray(ctx.primaryLanguages)
    ? ctx.primaryLanguages
        .filter(
          (l): l is { name: string; percentage: number } =>
            Boolean(l) &&
            typeof l === "object" &&
            isNonEmptyString((l as { name?: unknown }).name) &&
            typeof (l as { percentage?: unknown }).percentage === "number"
        )
        .slice(0, 8)
        .map((l) => ({ name: l.name.trim(), percentage: l.percentage }))
    : [];

  const repositories = Array.isArray(ctx.repositories)
    ? ctx.repositories
        .filter(
          (r): r is Record<string, unknown> =>
            Boolean(r) &&
            typeof r === "object" &&
            isNonEmptyString((r as { name?: unknown }).name)
        )
        .slice(0, MAX_CONTEXT_REPOS)
        .map((r) => ({
          name: String(r.name).trim(),
          description: isNonEmptyString(r.description)
            ? r.description.trim().slice(0, 200)
            : "No description provided.",
          language: isNonEmptyString(r.language) ? r.language.trim() : "Other",
          stars: typeof r.stars === "number" ? r.stars : 0,
          forks: typeof r.forks === "number" ? r.forks : 0,
          updatedAt: isNonEmptyString(r.updatedAt) ? r.updatedAt.trim() : "",
          topics: Array.isArray(r.topics)
            ? r.topics
                .filter((t): t is string => isNonEmptyString(t))
                .slice(0, 5)
            : [],
        }))
    : [];

  return {
    username: ctx.username.trim(),
    bio: isNonEmptyString(ctx.bio) ? ctx.bio.trim().slice(0, 300) : undefined,
    publicRepoCount:
      typeof ctx.publicRepoCount === "number" ? ctx.publicRepoCount : undefined,
    primaryLanguages,
    repositories,
  };
}

function validateRoadmapPayload(
  raw: unknown
): { analysis: RoadmapDeveloperAnalysis; weeks: RoadmapWeek[] } | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const analysisRaw = record.analysis;
  const weeksRaw = record.weeks;

  if (!analysisRaw || typeof analysisRaw !== "object" || Array.isArray(analysisRaw)) {
    return null;
  }

  const a = analysisRaw as Record<string, unknown>;
  if (
    !isStringArray(a.strongestTechnologies) ||
    !isStringArray(a.currentlyUsing) ||
    !isStringArray(a.missingSkills) ||
    !isStringArray(a.improvementAreas) ||
    !isStringArray(a.nextLevelProjects) ||
    !isNonEmptyString(a.whyThisRoadmap)
  ) {
    return null;
  }

  if (!Array.isArray(weeksRaw) || weeksRaw.length !== 4) {
    return null;
  }

  const weeks: RoadmapWeek[] = [];

  for (let i = 0; i < weeksRaw.length; i++) {
    const item = weeksRaw[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return null;
    }

    const w = item as Record<string, unknown>;
    if (
      typeof w.weekNumber !== "number" ||
      !isNonEmptyString(w.title) ||
      !isNonEmptyString(w.estimatedHours) ||
      !isNonEmptyStringArray(w.learningObjectives) ||
      !isNonEmptyStringArray(w.topicsToStudy) ||
      !isNonEmptyString(w.practicalTask) ||
      !isNonEmptyString(w.measurableOutcome)
    ) {
      return null;
    }

    weeks.push({
      weekNumber: i + 1,
      title: w.title.trim(),
      estimatedHours: w.estimatedHours.trim(),
      learningObjectives: w.learningObjectives.map((s) => s.trim()),
      topicsToStudy: w.topicsToStudy.map((s) => s.trim()),
      practicalTask: w.practicalTask.trim(),
      measurableOutcome: w.measurableOutcome.trim(),
    });
  }

  return {
    analysis: {
      strongestTechnologies: a.strongestTechnologies.map((s) => s.trim()),
      currentlyUsing: a.currentlyUsing.map((s) => s.trim()),
      missingSkills: a.missingSkills.map((s) => s.trim()),
      improvementAreas: a.improvementAreas.map((s) => s.trim()),
      nextLevelProjects: a.nextLevelProjects.map((s) => s.trim()),
      whyThisRoadmap: a.whyThisRoadmap.trim(),
    },
    weeks,
  };
}

function buildGithubContextBlock(ctx: RoadmapGithubContext | null): string {
  if (!ctx) {
    return [
      "GitHub Profile Data: Not provided.",
      "Note: Base the analysis strictly on the user-entered skills, target role, experience level, and weekly hours below.",
    ].join("\n");
  }

  const langSummary =
    ctx.primaryLanguages.length > 0
      ? ctx.primaryLanguages
          .map((l) => `${l.name} (${l.percentage}%)`)
          .join(", ")
      : "No primary languages detected";

  const repoLines =
    ctx.repositories.length > 0
      ? ctx.repositories.map((repo) => {
          const topicsStr =
            repo.topics.length > 0 ? ` | topics: ${repo.topics.join(", ")}` : "";
          return `- ${repo.name} [${repo.language}] (${repo.stars} stars, ${repo.forks} forks, updated ${repo.updatedAt}): ${repo.description}${topicsStr}`;
        })
      : ["- No public repositories provided."];

  return [
    `GitHub Username: @${ctx.username}`,
    `GitHub Bio: ${ctx.bio ?? "Not specified"}`,
    `Public Repositories Count: ${ctx.publicRepoCount ?? ctx.repositories.length}`,
    `Detected Primary Languages: ${langSummary}`,
    `Recently Updated Repositories (${ctx.repositories.length}):`,
    ...repoLines,
  ].join("\n");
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

  const {
    currentSkills,
    targetRole,
    experienceLevel,
    weeklyHours,
    githubContext: rawGithubContext,
  } = body as Record<string, unknown>;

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
  if (!Number.isFinite(parsedHours) || parsedHours < 1 || parsedHours > 80) {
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

  const githubContext = sanitizeGithubContext(rawGithubContext);
  const roundedHours = Math.round(parsedHours);

  try {
    // JSON mode + responseSchema require Gemini API v1beta
    const ai = new GoogleGenAI({ apiKey, apiVersion: GEMINI_API_VERSION });

    const prompt = [
      `You are a senior engineering mentor creating a deeply personalized, practical 4-week growth roadmap.`,
      ``,
      `STRICT GROUNDING RULES:`,
      `- Use ONLY the supplied developer information below.`,
      `- Do NOT assume or invent technologies that are neither demonstrated in the GitHub repositories/descriptions/topics nor explicitly entered in Current Skills.`,
      `- Clearly distinguish between technologies demonstrated in GitHub repositories (strongestTechnologies) and skills explicitly entered by the user (currentlyUsing).`,
      `- Do NOT recommend beginner tutorials for technologies the developer already demonstrates (for example, if they already build with TypeScript/Next.js, do not recommend learning React basics from scratch).`,
      `- Prioritize practical project development and portfolio-ready deliverables.`,
      `- Adjust task difficulty to "${experienceLevel}" and keep each week realistic for ${roundedHours} hours/week.`,
      `- Generate EXACTLY 4 progressive weeks where each week builds directly on the previous week.`,
      ``,
      `DEVELOPER INPUTS:`,
      `User-Entered Current Skills: ${currentSkills.trim()}`,
      `Target Role: ${targetRole.trim()}`,
      `Experience Level: ${experienceLevel}`,
      `Weekly Learning Hours: ${roundedHours} hours/week`,
      ``,
      buildGithubContextBlock(githubContext),
      ``,
      `OUTPUT REQUIREMENTS:`,
      `1. "analysis":`,
      `   - strongestTechnologies: technologies clearly demonstrated in the GitHub repositories/descriptions (or empty if none)`,
      `   - currentlyUsing: skills explicitly entered by the user or actively used`,
      `   - missingSkills: concrete gaps needed for the target role`,
      `   - improvementAreas: practical engineering areas to strengthen (e.g., testing, CI, API design, system architecture)`,
      `   - nextLevelProjects: 2-3 concrete project ideas building on their actual stack`,
      `   - whyThisRoadmap: 2-3 sentences explaining which specific GitHub repositories, languages, or user-entered skills shaped this roadmap`,
      `2. "weeks": exactly 4 progressive weeks (weekNumber 1..4), each with:`,
      `   - title: concise progressive theme`,
      `   - estimatedHours: realistic time breakdown fitting ${roundedHours} hrs/week (e.g. "${roundedHours} hrs (4h study, ${Math.max(1, roundedHours - 4)}h building)")`,
      `   - learningObjectives: 2-3 specific objectives`,
      `   - topicsToStudy: 3-5 concrete technical topics`,
      `   - practicalTask: one hands-on deliverable building on the developer's real stack`,
      `   - measurableOutcome: one verifiable engineering outcome`,
    ].join("\n");

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.3,
        maxOutputTokens: 2500,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: {
              type: Type.OBJECT,
              properties: {
                strongestTechnologies: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                currentlyUsing: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                missingSkills: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                improvementAreas: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                nextLevelProjects: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                whyThisRoadmap: { type: Type.STRING },
              },
              required: [
                "strongestTechnologies",
                "currentlyUsing",
                "missingSkills",
                "improvementAreas",
                "nextLevelProjects",
                "whyThisRoadmap",
              ],
            },
            weeks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  weekNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  estimatedHours: { type: Type.STRING },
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
                  "estimatedHours",
                  "learningObjectives",
                  "topicsToStudy",
                  "practicalTask",
                  "measurableOutcome",
                ],
              },
            },
          },
          required: ["analysis", "weeks"],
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

    const validated = validateRoadmapPayload(parsed);
    if (!validated) {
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
      weeklyHours: roundedHours,
      personalizedWithGithub: Boolean(githubContext),
      analysis: validated.analysis,
      weeks: validated.weeks,
    };

    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    return handleGeminiRouteError(
      "POST /api/roadmap",
      err,
      "Unable to generate growth roadmap right now. Please try again."
    );
  }
}
