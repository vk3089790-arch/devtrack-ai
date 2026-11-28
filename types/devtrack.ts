export type DashboardViewState = "ready" | "loading" | "empty" | "error";

export interface ReadinessCriterion {
  label: string;
  points: number;
  maxPoints: number;
}

export interface DeveloperProfile {
  username: string;
  name: string;
  bio: string;
  avatarInitials: string;
  avatarUrl?: string;
  location: string;
  companyOrSchool: string;
  githubUrl: string;
  followers: number;
  following: number;
  joinedYear: number;
  readinessScore: number; // 0 - 100 heuristic estimate
  readinessLabel: "Internship Ready" | "Strong Candidate" | "Building Momentum";
  readinessCriteria?: ReadinessCriterion[];
}

export interface GitHubApiResponse {
  profile: DeveloperProfile;
  metrics: {
    publicRepoCount: number;
    fetchedRepoCount: number;
    detectedLanguageRepoCount: number;
    excludedLanguageRepoCount: number;
    totalStars: number;
    totalForks: number;
  };
  languages: LanguageStat[];
  repositories: Repository[];
}

export interface DashboardStat {
  id: string;
  label: string;
  value: string;
  change: string;
  trend: "up" | "neutral" | "down";
  helperText: string;
}

export interface Repository {
  id: string;
  name: string;
  description: string;
  language: string;
  languageColor: string;
  stars: number;
  forks: number;
  updatedAt: string;
  reviewStatus: "Reviewed" | "Pending" | "Needs Attention";
  topics: string[];
  url: string;
}

export interface LanguageStat {
  name: string;
  percentage: number;
  color: string;
  bytesLabel: string;
}

export type FindingSeverity = "High" | "Medium" | "Suggestion";

export interface CodeReviewFinding {
  id: string;
  title: string;
  severity: FindingSeverity;
  filePath: string;
  summary: string;
  recommendation: string;
}

export interface CodeReviewSummary {
  repoName: string;
  grade: string;
  score: number;
  lastAnalyzed: string;
  strengths: string[];
  findings: CodeReviewFinding[];
}

export interface AiCodeReviewRequest {
  code: string;
  language: string;
}

export interface AiCodeReviewResult {
  summary: string;
  potentialBugs: string[];
  codeQualityImprovements: string[];
  timeComplexity: string;
  spaceComplexity: string;
  improvedCodeExample: string;
}

export interface RoadmapWeek {
  weekNumber: number;
  title: string;
  learningObjectives: string[];
  topicsToStudy: string[];
  practicalTask: string;
  measurableOutcome: string;
}

export interface AiRoadmapResult {
  targetRole: string;
  experienceLevel: string;
  weeklyHours: number;
  weeks: RoadmapWeek[];
}

export type RoadmapStatus = "completed" | "in_progress" | "upcoming";

export interface RoadmapMilestone {
  id: string;
  phase: string;
  title: string;
  description: string;
  priority: "High" | "Medium" | "Low";
  status: RoadmapStatus;
  estimatedTime: string;
  actionItems: {
    id: string;
    label: string;
    done: boolean;
  }[];
}

export interface DeveloperDashboardData {
  profile: DeveloperProfile;
  stats: DashboardStat[];
  repositories: Repository[];
  languages: LanguageStat[];
  languageMeta?: {
    detectedLanguageRepoCount: number;
    excludedLanguageRepoCount: number;
  };
  codeReview: CodeReviewSummary;
  roadmap: RoadmapMilestone[];
}
