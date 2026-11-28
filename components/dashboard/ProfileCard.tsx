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
                className="h-16 w-16 shrink-0 rounded-2xl border border-indigo-500/30 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/25 to-cyan-500/20 font-mono text-xl font-semibold text-indigo-200">
                {profile.avatarInitials}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-semibold tracking-tight text-white">
                  {profile.name}
                </h1>
                <span className="font-mono text-sm text-zinc-400">
                  @{profile.username}
                </span>
                <Badge variant="emerald">{profile.readinessLabel}</Badge>
              </div>

              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-300">
                {profile.bio}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-zinc-500" />
                  {profile.companyOrSchool}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                  {profile.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-zinc-500" />
                  <strong className="font-mono text-zinc-200">
                    {profile.followers}
                  </strong>{" "}
                  followers ·{" "}
                  <strong className="font-mono text-zinc-200">
                    {profile.following}
                  </strong>{" "}
                  following
                </span>
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300"
                >
                  GitHub Profile
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Heuristic Profile Signal Estimate Box */}
          <div className="shrink-0 rounded-xl border border-white/[0.08] bg-[#090d16] p-4 lg:w-64">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Profile Signal Estimate</span>
              <span className="font-mono text-zinc-500">
                Since {profile.joinedYear}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-semibold text-white">
                {profile.readinessScore}
              </span>
              <span className="font-mono text-xs text-zinc-500">/ 100</span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${profile.readinessScore}%` }}
              />
            </div>

            {profile.readinessCriteria && profile.readinessCriteria.length > 0 && (
              <div className="mt-3 space-y-1 border-t border-white/[0.06] pt-2.5">
                {profile.readinessCriteria.map((c) => (
                  <div
                    key={c.label}
                    className="flex items-center justify-between font-mono text-[10px] text-zinc-400"
                  >
                    <span>{c.label}</span>
                    <span className="text-zinc-300">
                      {c.points}/{c.maxPoints}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <p className="mt-2.5 text-[10px] leading-relaxed text-zinc-500">
              Heuristic estimate from public GitHub signals only — not a
              recruiter assessment.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
