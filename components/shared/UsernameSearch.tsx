"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, GitBranch, Search } from "lucide-react";
import type { FormEvent } from "react";

interface UsernameSearchProps {
  initialValue?: string;
  size?: "hero" | "compact";
  placeholder?: string;
  showSamples?: boolean;
  onSearch?: (username: string) => void;
}

export function UsernameSearch({
  initialValue = "",
  size = "hero",
  placeholder = "Enter GitHub username (e.g. vk3089790-arch)",
  onSearch,
}: UsernameSearchProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const [validationError, setValidationError] = useState<string | null>(null);

  const submitUsername = (raw: string) => {
    const cleaned = raw.trim().replace(/^@/, "");
    if (!cleaned) {
      setValidationError("Please enter a GitHub username to analyze.");
      return;
    }
    setValidationError(null);

    if (onSearch) {
      onSearch(cleaned);
    } else {
      router.push(`/dashboard?username=${encodeURIComponent(cleaned)}`);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitUsername(value);
  };

  const isHero = size === "hero";

  return (
    <div className="w-full">
      <form
        onSubmit={handleSubmit}
        className={`relative flex items-center rounded-[var(--radius-card)] border bg-[var(--surface)] transition-colors duration-150 focus-within:border-[#cede62]/50 focus-within:ring-2 focus-within:ring-[#cede62]/15 ${
          validationError
            ? "border-[#c44]/50"
            : "border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
        } ${isHero ? "p-1.5 shadow-lg shadow-black/40" : "p-1"}`}
      >
        <div
          className={`flex items-center text-[var(--text-muted)] ${
            isHero ? "pl-3 pr-2" : "pl-2.5 pr-1.5"
          }`}
        >
          {isHero ? (
            <GitBranch className="h-4 w-4 text-[var(--text-secondary)]" />
          ) : (
            <Search className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          )}
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (validationError) setValidationError(null);
          }}
          placeholder={placeholder}
          aria-label="GitHub username"
          className={`w-full bg-transparent font-mono text-[var(--text-primary)] placeholder:font-sans placeholder:text-[var(--text-muted)] focus:outline-none ${
            isHero ? "py-2 text-sm sm:text-base" : "py-1.5 text-xs sm:text-sm"
          }`}
        />

        <button
          type="submit"
          className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--radius-control)] bg-[#cede62] font-semibold text-[#040404] transition-colors duration-150 hover:bg-[#d8e870] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#cede62]/40 ${
            isHero ? "h-9 px-4 text-sm" : "h-7 px-3 text-xs"
          }`}
        >
          <span>{isHero ? "Analyze Profile" : "Analyze"}</span>
          <ArrowRight className={isHero ? "h-4 w-4" : "h-3.5 w-3.5"} />
        </button>
      </form>

      {validationError && (
        <p className="mt-2 text-left text-xs text-[#f08080]">
          {validationError}
        </p>
      )}
    </div>
  );
}
