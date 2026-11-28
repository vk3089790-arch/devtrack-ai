import type { ReactNode } from "react";
import { AlertTriangle, FolderGit2, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";

interface StateNoticeProps {
  type: "empty" | "error";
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

  return (
    <Card className="border-dashed border-white/15">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <div
          className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl border ${
            isError
              ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
              : "border-indigo-500/30 bg-indigo-500/10 text-indigo-400"
          }`}
        >
          {isError ? (
            <AlertTriangle className="h-5 w-5" />
          ) : (
            <FolderGit2 className="h-5 w-5" />
          )}
        </div>
        <h3 className="text-base font-semibold text-zinc-100">{title}</h3>
        <p className="mt-1.5 max-w-md text-sm text-zinc-400">{description}</p>
        {extra && <div className="mt-4">{extra}</div>}
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="mt-6 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] px-4 py-2 text-xs font-medium text-zinc-100 transition hover:bg-white/[0.1]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {actionLabel}
          </button>
        )}
      </CardContent>
    </Card>
  );
}
