# DevTrack AI

**AI-powered developer analytics and growth dashboard.**

DevTrack AI helps developers and internship candidates inspect public GitHub profiles, visualize repository and language metrics, run static AI code reviews powered by Google Gemini, and generate personalized four-week learning roadmaps.

Repository: [github.com/vk3089790-arch/devtrack-ai](https://github.com/vk3089790-arch/devtrack-ai)

---

## Features

1. **GitHub Profile Analytics & Repository Insights**
   - Fetches public user profile metadata and up to 100 recently updated repositories via a server-side Next.js Route Handler (`GET /api/github/[username]`).
   - Displays public repository count, total stars, total forks, primary stack, and a transparent heuristic **Profile Signal Estimate** based strictly on public GitHub metrics.
   - Supports filtering repositories by review status (`All`, `Pending`, `Reviewed`, `Needs Attention`) with clear loading, empty, invalid-username, and rate-limit states.

2. **Language Distribution & Repository Statistics**
   - Aggregates primary repository languages across fetched repositories and renders an interactive donut chart using **Recharts**, clearly noting that repositories without a detected primary language are excluded.

3. **Gemini-Powered AI Code Reviews**
   - Submits code snippets and target language to `POST /api/review` using `@google/genai` (`gemini-2.5-flash` with JSON schema output on `v1beta`).
   - Returns structured feedback: summary, potential bugs, code quality improvements, time and space complexity, and a refactored code example.
   - Performs static analysis only — submitted code is never executed.

4. **Personalized Four-Week AI Learning Roadmaps**
   - Generates a structured 4-week plan via `POST /api/roadmap` tailored to current skills, target role, experience level (`Beginner`, `Intermediate`, `Advanced`), and weekly learning hours.
   - Each week includes learning objectives, topics to study, one practical task, and one measurable outcome, with interactive week-completion tracking.

5. **Responsive Dark-Themed Dashboard**
   - Built with a modern developer-tool aesthetic featuring a collapsible mobile navigation drawer, desktop sidebar, and reusable UI components.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Charts:** Recharts
- **Icons:** Lucide React
- **AI SDK:** Google Gen AI SDK (`@google/genai`)
- **External APIs:** GitHub REST API, Google Gemini API

---

## Architecture

DevTrack AI keeps all third-party API calls and secrets on the server using Next.js Route Handlers:

- **Client UI (`app/page.tsx`, `app/dashboard/page.tsx`, `components/`)**
  - Renders the landing page and interactive dashboard without direct access to API keys.
  - Communicates exclusively with internal `/api/*` endpoints.
- **Server Route Handlers (`app/api/`)**
  - `GET /api/github/[username]` — Fetches and aggregates public GitHub profile and repository data, handles `404`, `400`, and `429` rate-limit responses.
  - `POST /api/review` — Validates code snippet length/lines and language, invokes Gemini structured JSON output, and validates the response schema before returning.
  - `POST /api/roadmap` — Validates roadmap inputs, invokes Gemini structured JSON output, and verifies the 4-week response schema.

---

## Project Structure

```text
devtrack-ai/
├── app/
│   ├── api/
│   │   ├── github/[username]/route.ts   # GitHub REST API proxy & metrics aggregation
│   │   ├── review/route.ts              # Gemini static code review endpoint
│   │   └── roadmap/route.ts             # Gemini 4-week roadmap endpoint
│   ├── dashboard/page.tsx               # Main analytics dashboard route
│   ├── globals.css                      # Global dark theme & Tailwind v4 setup
│   ├── layout.tsx                       # Root layout & Geist font configuration
│   └── page.tsx                         # Landing page
├── components/
│   ├── dashboard/                       # Sidebar, TopBar, ProfileCard, StatCards,
│   │                                    # RepositoryList, LanguageChart,
│   │                                    # AiCodeReviewSection, GrowthRoadmapSection,
│   │                                    # DashboardClient, DashboardSkeleton
│   ├── landing/                         # Navbar, HeroSection, FeatureCards, CtaSection
│   ├── shared/                          # UsernameSearch
│   └── ui/                              # Badge, Card, Logo, StateNotice
├── data/
│   └── mock/developerData.ts            # Sample handles & static roadmap preview data
├── lib/
│   └── services/developerService.ts     # Client-side API service & state mapping
└── types/
    └── devtrack.ts                      # Shared TypeScript interfaces
```

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/vk3089790-arch/devtrack-ai.git
cd devtrack-ai
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
GEMINI_API_KEY=your_google_gemini_api_key
```

> **Security Note:** `GEMINI_API_KEY` is read strictly on the server inside `app/api/review/route.ts` and `app/api/roadmap/route.ts`. `.env.local` is ignored by `.gitignore` (`.env*`) and **must never be committed** to version control.
>
> Optional: You may also set `GITHUB_TOKEN` in `.env.local` if you want higher GitHub REST API rate limits on the server.

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Create an optimized production build
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint checks

---

## Usage

1. **Landing Page (`/`)**: Enter any public GitHub username (or pick a sample handle) in the search bar to open the dashboard.
2. **GitHub Analytics (`/dashboard`)**: Inspect profile details, repository stats, language distribution, and recently updated repositories.
3. **AI Code Review**: Select a programming language, paste a code snippet (up to 15,000 characters / 400 lines), and click **Run AI Review** to receive bug detection, complexity analysis, and an improved code example.
4. **AI Growth Roadmap**: Enter your current skills (pre-filled from detected repository languages), target role, experience level, and weekly hours, then click **Generate 4-Week Roadmap**.
