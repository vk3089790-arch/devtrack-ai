import type { DeveloperDashboardData } from "@/types/devtrack";

/**
 * MOCK DATA ONLY — FOR FRONTEND VISUAL DEVELOPMENT.
 *
 * Keep this file strictly separate from future real API integrations
 * (GitHub REST/GraphQL API and Google Gemini API).
 */
export const MOCK_DEVELOPER_PROFILES: Record<string, DeveloperDashboardData> = {
  "alexchen-dev": {
    profile: {
      username: "alexchen-dev",
      name: "Alex Chen",
      bio: "CS Junior building full-stack TypeScript apps, developer tooling, and distributed systems experiments.",
      avatarInitials: "AC",
      location: "San Francisco, CA",
      companyOrSchool: "UC Berkeley · B.S. EECS '27",
      githubUrl: "https://github.com/alexchen-dev",
      followers: 184,
      following: 62,
      joinedYear: 2022,
      readinessScore: 86,
      readinessLabel: "Internship Ready",
    },
    stats: [
      {
        id: "repos",
        label: "Public Repositories",
        value: "28",
        change: "+4 this quarter",
        trend: "up",
        helperText: "12 with active CI & READMEs",
      },
      {
        id: "stars",
        label: "Total Stars",
        value: "342",
        change: "+58 last 30d",
        trend: "up",
        helperText: "Across 14 original projects",
      },
      {
        id: "commits",
        label: "Commits (90d)",
        value: "418",
        change: "4.6 / day avg",
        trend: "up",
        helperText: "Consistent weekly streak",
      },
      {
        id: "quality",
        label: "AI Code Quality",
        value: "88/100",
        change: "+6 pts",
        trend: "up",
        helperText: "Strong TypeScript & modularity",
      },
    ],
    repositories: [
      {
        id: "repo-1",
        name: "pulse-metrics-cli",
        description:
          "Lightweight terminal profiler for Node.js & Next.js build times with flamegraph export.",
        language: "TypeScript",
        languageColor: "#3178c6",
        stars: 164,
        forks: 23,
        updatedAt: "2 days ago",
        reviewStatus: "Reviewed",
        topics: ["cli", "nodejs", "profiling", "typescript"],
        url: "https://github.com/alexchen-dev/pulse-metrics-cli",
      },
      {
        id: "repo-2",
        name: "raft-kv-store",
        description:
          "Fault-tolerant distributed key-value store implementing Raft leader election and log replication.",
        language: "Go",
        languageColor: "#00add8",
        stars: 98,
        forks: 14,
        updatedAt: "5 days ago",
        reviewStatus: "Needs Attention",
        topics: ["distributed-systems", "raft", "golang"],
        url: "https://github.com/alexchen-dev/raft-kv-store",
      },
      {
        id: "repo-3",
        name: "querylens-studio",
        description:
          "Visual PostgreSQL EXPLAIN ANALYZE plan inspector with bottleneck annotations.",
        language: "TypeScript",
        languageColor: "#3178c6",
        stars: 52,
        forks: 7,
        updatedAt: "1 week ago",
        reviewStatus: "Reviewed",
        topics: ["postgresql", "nextjs", "sql"],
        url: "https://github.com/alexchen-dev/querylens-studio",
      },
      {
        id: "repo-4",
        name: "tiny-autograd",
        description:
          "Minimal scalar and tensor autograd engine built from scratch in Python for learning backpropagation.",
        language: "Python",
        languageColor: "#3572a5",
        stars: 28,
        forks: 5,
        updatedAt: "3 weeks ago",
        reviewStatus: "Pending",
        topics: ["ml", "python", "autograd"],
        url: "https://github.com/alexchen-dev/tiny-autograd",
      },
    ],
    languages: [
      { name: "TypeScript", percentage: 48, color: "#6366f1", bytesLabel: "1.84 MB" },
      { name: "Go", percentage: 24, color: "#06b6d4", bytesLabel: "920 KB" },
      { name: "Python", percentage: 16, color: "#10b981", bytesLabel: "610 KB" },
      { name: "SQL / Shell", percentage: 12, color: "#f59e0b", bytesLabel: "450 KB" },
    ],
    codeReview: {
      repoName: "pulse-metrics-cli",
      grade: "A-",
      score: 88,
      lastAnalyzed: "Mock preview · Gemini integration in Phase 2",
      strengths: [
        "Clean separation between CLI argument parsing and core metric collectors.",
        "Strict TypeScript types with zero implicit `any` usage across `src/`.",
        "Well-structured README with installation steps and sample output.",
      ],
      findings: [
        {
          id: "f-1",
          title: "Add unit tests for edge-case empty trace files",
          severity: "High",
          filePath: "src/parsers/traceParser.ts",
          summary:
            "Empty or truncated JSON trace streams currently throw an unhandled SyntaxError.",
          recommendation:
            "Wrap stream parsing in a typed Result helper and add Vitest regression cases.",
        },
        {
          id: "f-2",
          title: "Extract repeated chalk formatting into a shared reporter",
          severity: "Medium",
          filePath: "src/commands/report.ts",
          summary:
            "Table formatting logic is duplicated between summary and verbose modes.",
          recommendation:
            "Create a single `formatMetricTable(rows, options)` utility to simplify maintenance.",
        },
        {
          id: "f-3",
          title: "Document exit codes in `--help` output",
          severity: "Suggestion",
          filePath: "src/cli.ts",
          summary:
            "CI users benefit from knowing non-zero exit codes for threshold failures.",
          recommendation:
            "Add an exit-code table to the CLI footer and README.",
        },
      ],
    },
    roadmap: [
      {
        id: "rm-1",
        phase: "Phase 1 · Foundations",
        title: "Strengthen Automated Testing & CI",
        description:
          "Recruiters look for reliable engineering habits. Add integration tests and GitHub Actions workflows to your top 2 pinned repos.",
        priority: "High",
        status: "in_progress",
        estimatedTime: "1–2 weeks",
        actionItems: [
          { id: "a-1", label: "Add Vitest suite to pulse-metrics-cli (>80% coverage)", done: true },
          { id: "a-2", label: "Configure GitHub Actions lint + test matrix", done: true },
          { id: "a-3", label: "Add race-detector tests to raft-kv-store", done: false },
        ],
      },
      {
        id: "rm-2",
        phase: "Phase 2 · Production Polish",
        title: "Ship Live Demos & Architecture Docs",
        description:
          "Make every flagship project effortless for an engineer to evaluate in under 60 seconds.",
        priority: "Medium",
        status: "upcoming",
        estimatedTime: "2 weeks",
        actionItems: [
          { id: "a-4", label: "Deploy querylens-studio demo with sample SQL plans", done: false },
          { id: "a-5", label: "Add architecture diagram to raft-kv-store README", done: false },
        ],
      },
      {
        id: "rm-3",
        phase: "Phase 3 · Open Source & Scale",
        title: "External OSS Contributions",
        description:
          "Demonstrate collaboration on unfamiliar codebases by landing 2–3 meaningful PRs in popular TypeScript or Go tools.",
        priority: "Low",
        status: "upcoming",
        estimatedTime: "3–4 weeks",
        actionItems: [
          { id: "a-6", label: "Submit bugfix or docs PR to a TypeScript OSS tool", done: false },
          { id: "a-7", label: "Write a short technical postmortem on Raft edge cases", done: false },
        ],
      },
    ],
  },

  "priya-systems": {
    profile: {
      username: "priya-systems",
      name: "Priya Nair",
      bio: "Systems & backend engineering intern candidate focused on Rust, observability, and API reliability.",
      avatarInitials: "PN",
      location: "Seattle, WA",
      companyOrSchool: "University of Washington · CS '26",
      githubUrl: "https://github.com/priya-systems",
      followers: 245,
      following: 89,
      joinedYear: 2021,
      readinessScore: 91,
      readinessLabel: "Internship Ready",
    },
    stats: [
      {
        id: "repos",
        label: "Public Repositories",
        value: "34",
        change: "+6 this quarter",
        trend: "up",
        helperText: "18 with automated test suites",
      },
      {
        id: "stars",
        label: "Total Stars",
        value: "519",
        change: "+94 last 30d",
        trend: "up",
        helperText: "Featured in Rust Weekly",
      },
      {
        id: "commits",
        label: "Commits (90d)",
        value: "512",
        change: "5.7 / day avg",
        trend: "up",
        helperText: "Zero broken main builds",
      },
      {
        id: "quality",
        label: "AI Code Quality",
        value: "92/100",
        change: "+4 pts",
        trend: "up",
        helperText: "Excellent error handling",
      },
    ],
    repositories: [
      {
        id: "repo-p1",
        name: "tracewire-rs",
        description:
          "Zero-allocation OpenTelemetry span exporter for high-throughput Rust microservices.",
        language: "Rust",
        languageColor: "#dea584",
        stars: 310,
        forks: 41,
        updatedAt: "1 day ago",
        reviewStatus: "Reviewed",
        topics: ["rust", "opentelemetry", "observability"],
        url: "https://github.com/priya-systems/tracewire-rs",
      },
      {
        id: "repo-p2",
        name: "rate-guard-gateway",
        description:
          "Token-bucket and sliding-window rate limiter proxy backed by Redis Lua scripts.",
        language: "TypeScript",
        languageColor: "#3178c6",
        stars: 129,
        forks: 19,
        updatedAt: "4 days ago",
        reviewStatus: "Reviewed",
        topics: ["redis", "api-gateway", "typescript"],
        url: "https://github.com/priya-systems/rate-guard-gateway",
      },
      {
        id: "repo-p3",
        name: "pg-lock-watcher",
        description:
          "CLI daemon that alerts on long-running PostgreSQL lock contention in staging.",
        language: "Python",
        languageColor: "#3572a5",
        stars: 80,
        forks: 11,
        updatedAt: "2 weeks ago",
        reviewStatus: "Pending",
        topics: ["postgres", "sre", "python"],
        url: "https://github.com/priya-systems/pg-lock-watcher",
      },
    ],
    languages: [
      { name: "Rust", percentage: 44, color: "#f97316", bytesLabel: "2.10 MB" },
      { name: "TypeScript", percentage: 31, color: "#6366f1", bytesLabel: "1.48 MB" },
      { name: "Python", percentage: 15, color: "#10b981", bytesLabel: "715 KB" },
      { name: "SQL / Shell", percentage: 10, color: "#06b6d4", bytesLabel: "470 KB" },
    ],
    codeReview: {
      repoName: "tracewire-rs",
      grade: "A",
      score: 92,
      lastAnalyzed: "Mock preview · Gemini integration in Phase 2",
      strengths: [
        "Idiomatic Rust error propagation using `thiserror` without `.unwrap()` in library paths.",
        "Comprehensive Criterion benchmarks included in `benches/`.",
      ],
      findings: [
        {
          id: "fp-1",
          title: "Document backpressure behavior when channel is full",
          severity: "Medium",
          filePath: "src/exporter/batch.rs",
          summary:
            "Drop-oldest policy is implemented cleanly but not surfaced in crate-level docs.",
          recommendation:
            "Add a concise doc comment and configuration example in `lib.rs`.",
        },
        {
          id: "fp-2",
          title: "Pin MSRV in Cargo.toml",
          severity: "Suggestion",
          filePath: "Cargo.toml",
          summary: "Helps downstream users verify toolchain compatibility.",
          recommendation: "Add `rust-version = \"1.78\"` to package metadata.",
        },
      ],
    },
    roadmap: [
      {
        id: "rmp-1",
        phase: "Phase 1 · Foundations",
        title: "Publish Crate & Semantic Versioning",
        description: "Package `tracewire-rs` for crates.io with automated release notes.",
        priority: "Medium",
        status: "completed",
        estimatedTime: "1 week",
        actionItems: [
          { id: "ap-1", label: "Add MIT/Apache-2.0 dual license", done: true },
          { id: "ap-2", label: "Automate cargo-release workflow", done: true },
        ],
      },
      {
        id: "rmp-2",
        phase: "Phase 2 · System Design",
        title: "Add Load-Test Benchmarks to Gateway",
        description: "Include k6 latency percentiles in `rate-guard-gateway` README.",
        priority: "High",
        status: "in_progress",
        estimatedTime: "1 week",
        actionItems: [
          { id: "ap-3", label: "Run k6 10k RPS benchmark", done: true },
          { id: "ap-4", label: "Publish p95/p99 comparison chart", done: false },
        ],
      },
    ],
  },
};

export const DEFAULT_MOCK_USERNAME = "shadcn";

export const SAMPLE_USERNAMES = ["shadcn", "gaearon"] as const;
