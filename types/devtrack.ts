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

export type RepoReviewStatus =
  | "Pending"
  | "Reviewing"
  | "Reviewed"
  | "Needs Attention"
  | "Failed";

export type RepoFindingCategory =
  | "Verified"
  | "Potential"
  | "Inspection Limitation";

export interface RepoReviewFinding {
  category: RepoFindingCategory;
  severity: ReviewSeverity;
  title: string;
  filePath: string;
  lineOrLocation: string;
  explanation: string;
  whyItMatters: string;
  recommendedFix: string;
}

export interface RepoInspectionScope {
  totalRelevantFiles: number;
  sourceFilesInspected: number;
  readmeInspected: boolean;
  treeTruncated?: boolean;
  truncatedFiles: string[];
  inaccessibleFiles: string[];
}

export interface RepoReviewResult {
  repoName: string;
  status: "Reviewed" | "Needs Attention";
  summary: string;
  strengths: string[];
  issues: string[];
  findings?: RepoReviewFinding[];
  inspectionScope?: RepoInspectionScope;
  analyzedFiles: string[];
  analyzedAt: string;
  commitSha?: string;
}

export type RecurringTechnicalCategory =
  | "Missing Response Status Checks"
  | "Security Vulnerability"
  | "Weak Input Validation"
  | "Exception Handling"
  | "Missing Error Handling"
  | "Performance Anti-Pattern"
  | "Maintainability & Correctness";

export interface RecurringIssueEvidence {
  repoName: string;
  analyzedAt: string;
  commitSha?: string;
  category: RepoFindingCategory;
  severity: ReviewSeverity;
  title: string;
  filePath: string;
  lineOrLocation: string;
  explanation: string;
  recommendedFix: string;
}

export interface RecurringIssue {
  id: string;
  title: string;
  explanation: string;
  technicalCategory: RecurringTechnicalCategory;
  highestSeverity: ReviewSeverity;
  occurrenceCount: number;
  affectedRepoCount: number;
  affectedRepos: string[];
  firstDetectedAt: string | null;
  lastDetectedAt: string | null;
  evidence: RecurringIssueEvidence[];
}

export interface RecurringIssuesSummary {
  totalRecurringIssues: number;
  totalAnalyzedRepos: number;
  totalReviewSnapshots: number;
  topCategories: { category: RecurringTechnicalCategory; count: number }[];
  issues: RecurringIssue[];
  insights: string[];
}

export interface GeminiCooldownState {
  model?: string;
  message: string;
  code: string;
  retryAt: string | null;
  recordedAt: string;
}

export interface RepoReviewState {
  status: RepoReviewStatus;
  result?: RepoReviewResult;
  error?: string;
  rateLimited?: boolean;
}

export interface RecommendationsResult {
  username: string;
  generatedAt: string;
  skillFocus: { title: string; reason: string }[];
  projectIdeas: { title: string; description: string; stack: string[] }[];
  repoImprovements: { repoName: string; suggestion: string }[];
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
  reviewStatus: RepoReviewStatus;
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

export type ReviewSeverity = "Critical" | "High" | "Medium" | "Low" | "Info";

export interface DetailedReviewFinding {
  title: string;
  severity: ReviewSeverity;
  lineOrLocation: string;
  explanation: string;
  whyItMatters: string;
  recommendedFix: string;
}

export interface AiCodeReviewResult {
  summary: string;
  overallAssessment: string;
  potentialBugs: DetailedReviewFinding[];
  securityFindings: DetailedReviewFinding[];
  performanceAnalysis: string;
  timeComplexity: string;
  spaceComplexity: string;
  codeQualityImprovements: DetailedReviewFinding[];
  improvedCodeExample: string | null;
  improvedCodeExplanation: string;
}

export interface RoadmapGithubRepoSummary {
  name: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  updatedAt: string;
  topics: string[];
}

export interface RoadmapGithubContext {
  username: string;
  bio?: string;
  publicRepoCount?: number;
  primaryLanguages: { name: string; percentage: number }[];
  repositories: RoadmapGithubRepoSummary[];
}

export interface RoadmapDeveloperAnalysis {
  strongestTechnologies: string[];
  currentlyUsing: string[];
  missingSkills: string[];
  improvementAreas: string[];
  nextLevelProjects: string[];
  whyThisRoadmap: string;
}

export interface RoadmapWeek {
  weekNumber: number;
  title: string;
  estimatedHours: string;
  learningObjectives: string[];
  topicsToStudy: string[];
  practicalTask: string;
  measurableOutcome: string;
}

export interface AiRoadmapResult {
  targetRole: string;
  experienceLevel: string;
  weeklyHours: number;
  personalizedWithGithub: boolean;
  analysis: RoadmapDeveloperAnalysis;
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
    fetchedRepoCount: number;
    detectedLanguageRepoCount: number;
    excludedLanguageRepoCount: number;
  };
  codeReview: CodeReviewSummary;
  roadmap: RoadmapMilestone[];
}
