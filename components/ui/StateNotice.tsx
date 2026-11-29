import type { ReactNode } from "react";
import { AlertTriangle, FolderGit2, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

interface StateNoticeProps {
  type: "empty" | "error" | "loading";
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  extra?: ReactNode;
}

export function StateNotice({
  type,
  title,
  description,
  actionLabel,
  onAction,
  extra,
}: StateNoticeProps) {
  const isError = type === "error";
  const isLoading = type === "loading";

  return (
    <Card
      className={
        isError
          ? "border-[#c44]/25 bg-[#c44]/[0.03]"
          : "border-dashed border-[var(--border-strong)]"
      }
    >
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <div
          className={`mb-4 flex h-11 w-11 items-center justify-center rounded-lg border ${
            isError
              ? "border-[#c44]/30 bg-[#c44]/10 text-[#f08080]"
              : isLoading
                ? "border-[#8a852b]/40 bg-[#8a852b]/10 text-[#cede62]"
                : "border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-muted)]"
          }`}
        >
          {isError ? (
            <AlertTriangle className="h-5 w-5" />
          ) : isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <FolderGit2 className="h-5 w-5" />
          )}
        </div>
        <h3 className="text-sm font-semibold tracking-tight text-[var(--text-primary)] sm:text-base">
          {title}
        </h3>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
          {description}
        </p>
        {extra && <div className="mt-4">{extra}</div>}
        {actionLabel && onAction && (
          <Button
            variant={isError ? "danger" : "secondary"}
            size="md"
            onClick={onAction}
            className="mt-6"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
