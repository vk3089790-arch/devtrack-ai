import { Building2, ExternalLink, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import type { DeveloperProfile } from "@/types/devtrack";

interface ProfileCardProps {
  profile: DeveloperProfile;
}

export function ProfileCard({ profile }: ProfileCardProps) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="p-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {/* Avatar */}
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatarUrl}
                alt={`${profile.name} avatar`}
                className="h-16 w-16 shrink-0 rounded-lg border border-[var(--border-strong)] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-[#8a852b]/30 bg-[#8a852b]/10 font-mono text-xl font-semibold text-[#cede62]">
                {profile.avatarInitials}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {profile.name}
                </h1>
                <span className="font-mono text-sm text-[var(--text-secondary)]">
                  @{profile.username}
                </span>
                <Badge variant="emerald">{profile.readinessLabel}</Badge>
              </div>

              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {profile.bio}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  {profile.companyOrSchool}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  {profile.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <strong className="font-mono text-[var(--text-primary)]">
                    {profile.followers}
                  </strong>{" "}
                  followers ·{" "}
                  <strong className="font-mono text-[var(--text-primary)]">
                    {profile.following}
                  </strong>{" "}
                  following
                </span>
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#8a852b] hover:text-[#cede62] transition-colors"
                >
                  GitHub Profile
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Profile Completeness Estimate Box */}
          <div className="shrink-0 rounded-[var(--radius-card)] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-4 lg:w-64">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Profile Completeness Estimate</span>
              <span className="font-mono text-[var(--text-muted)]">
                Since {profile.joinedYear}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-semibold text-[var(--text-primary)]">
                {profile.readinessScore}
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">/ 100</span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">
              Estimate from public profile criteria, not an official GitHub score.
            </p>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-[#cede62] transition-all duration-500"
                style={{ width: `${profile.readinessScore}%` }}
              />
            </div>

            {profile.readinessCriteria && profile.readinessCriteria.length > 0 && (
              <div className="mt-3 space-y-1 border-t border-[var(--border-subtle)] pt-2.5">
                {profile.readinessCriteria.map((c) => (
                  <div
                    key={c.label}
                    className="flex items-center justify-between font-mono text-[10px]"
                  >
                    <span className="text-[var(--text-secondary)]">{c.label}</span>
                    <span
                      className={
                        c.points >= c.maxPoints ? "text-[#cede62]" : "text-[var(--text-muted)]"
                      }
                    >
                      {c.points}/{c.maxPoints}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
