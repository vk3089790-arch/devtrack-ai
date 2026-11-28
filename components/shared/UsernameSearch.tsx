"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, GitBranch, Search } from "lucide-react";
import { SAMPLE_USERNAMES } from "@/data/mock/developerData";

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
  placeholder = "Enter GitHub username (e.g. alexchen-dev)",
  showSamples = false,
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
        className={`relative flex items-center rounded-xl border bg-[#0b0f17]/90 transition-all focus-within:border-indigo-500/60 focus-within:ring-2 focus-within:ring-indigo-500/20 ${
          validationError
            ? "border-rose-500/50"
            : "border-white/[0.1] hover:border-white/[0.18]"
        } ${isHero ? "p-1.5 shadow-2xl shadow-indigo-950/30" : "p-1"}`}
      >
        <div
          className={`flex items-center text-zinc-400 ${
            isHero ? "pl-3 pr-2" : "pl-2.5 pr-1.5"
          }`}
        >
          {isHero ? (
            <GitBranch className="h-5 w-5 text-zinc-400" />
          ) : (
            <Search className="h-4 w-4 text-zinc-400" />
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
          className={`w-full bg-transparent font-mono text-zinc-100 placeholder:font-sans placeholder:text-zinc-500 focus:outline-none ${
            isHero ? "py-2.5 text-sm sm:text-base" : "py-1.5 text-xs sm:text-sm"
          }`}
        />

        <button
          type="submit"
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-500 font-medium text-white transition hover:bg-indigo-400 active:scale-[0.99] ${
            isHero
              ? "px-4 py-2.5 text-sm shadow-sm shadow-indigo-500/25"
              : "px-3 py-1.5 text-xs"
          }`}
        >
          <span>{isHero ? "Analyze Profile" : "Analyze"}</span>
          <ArrowRight className={isHero ? "h-4 w-4" : "h-3.5 w-3.5"} />
        </button>
      </form>

      {validationError && (
        <p className="mt-2 text-left text-xs text-rose-400">
          {validationError}
        </p>
      )}

      {showSamples && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-400">
          <span>Try sample profile:</span>
          {SAMPLE_USERNAMES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setValue(sample);
                submitUsername(sample);
              }}
              className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-xs text-zinc-300 transition hover:border-indigo-500/40 hover:bg-indigo-500/10 hover:text-indigo-200"
            >
              @{sample}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
