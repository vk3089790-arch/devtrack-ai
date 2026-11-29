import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";

export function CtaSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Card className="border-[var(--border-strong)] bg-[var(--surface)]">
        <CardContent className="flex flex-col items-start justify-between gap-6 p-7 sm:p-10 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Ready to inspect your GitHub repositories?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Open the dashboard to analyze public repositories, surface
              recurring code patterns, and track weekly engineering goals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-control)] bg-[#cede62] px-5 text-sm font-semibold text-[#040404] transition-colors duration-150 hover:bg-[#d8e870] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#cede62]/40"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--border-subtle)] bg-[var(--background)]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-7 sm:flex-row sm:px-6">
        <Logo />
        <nav className="flex flex-wrap items-center gap-5 text-xs text-[var(--text-secondary)]">
          <Link href="#features" className="hover:text-[var(--text-primary)]">
            Features
          </Link>
          <Link href="#preview" className="hover:text-[var(--text-primary)]">
            Preview
          </Link>
          <Link href="#workflow" className="hover:text-[var(--text-primary)]">
            How It Works
          </Link>
          <Link href="/dashboard" className="hover:text-[var(--text-primary)]">
            Dashboard
          </Link>
        </nav>
        <p className="font-mono text-[11px] text-[var(--text-muted)]">
          DevTrack AI · GitHub &amp; Gemini
        </p>
      </div>
    </footer>
  );
}
