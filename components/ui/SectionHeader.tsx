import type { ReactNode } from "react";

export interface SectionHeaderProps {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function SectionHeader({
  icon,
  title,
  description,
  badge,
  actions,
  className = "",
}: SectionHeaderProps) {
  return (
    <div
      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          {icon && (
            <span className="flex shrink-0 items-center text-[var(--text-secondary)]">
              {icon}
            </span>
          )}
          <h3 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            {title}
          </h3>
          {badge}
        </div>
        {description && (
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {actions}
        </div>
      )}
    </div>
  );
}
