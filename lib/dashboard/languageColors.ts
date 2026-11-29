/**
 * Coordinated Haulix-inspired language color mapping strictly using only
 * the seven approved palette colors:
 * #040404, #5C5C5B, #523A19, #F4F4F4, #9E9F9F, #8A852B, #CEDE62
 */
const HAULIX_LANGUAGE_PALETTE = [
  "#CEDE62",
  "#8A852B",
  "#9E9F9F",
  "#523A19",
  "#5C5C5B",
  "#F4F4F4",
] as const;

const KNOWN_LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#CEDE62",
  JavaScript: "#8A852B",
  Python: "#9E9F9F",
  Go: "#523A19",
  Rust: "#5C5C5B",
  Java: "#F4F4F4",
  "C++": "#8A852B",
  C: "#5C5C5B",
  "C#": "#CEDE62",
  Ruby: "#523A19",
  PHP: "#9E9F9F",
  Swift: "#CEDE62",
  Kotlin: "#F4F4F4",
  HTML: "#9E9F9F",
  CSS: "#5C5C5B",
  Shell: "#8A852B",
  Dockerfile: "#523A19",
};

export function getHaulixLanguageColor(
  language: string | null | undefined,
  index = 0
): string {
  if (!language || language === "Other") {
    return "#5C5C5B";
  }
  return (
    KNOWN_LANGUAGE_COLORS[language] ??
    HAULIX_LANGUAGE_PALETTE[index % HAULIX_LANGUAGE_PALETTE.length]
  );
}
