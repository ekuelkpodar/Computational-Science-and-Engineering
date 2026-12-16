import { Badge } from "@/components/ui/primitives";
import { ShieldCheck, ShieldAlert, ShieldQuestion, Archive, Shield } from "lucide-react";

const MAP = {
  verified: { tone: "success", label: "Verified", Icon: ShieldCheck, help: "Reviewed and supported by checked references." },
  partially_verified: { tone: "accent", label: "Partially verified", Icon: Shield, help: "At least one cited reference was matched in Crossref; the explanation itself has not been expert-reviewed." },
  pending_review: { tone: "warning", label: "Pending review", Icon: ShieldQuestion, help: "Original educational content that has not yet been independently reviewed." },
  needs_correction: { tone: "danger", label: "Needs correction", Icon: ShieldAlert, help: "Flagged for correction." },
  archived: { tone: "muted", label: "Archived", Icon: Archive, help: "Retained for reference; no longer maintained." },
} as const;
export function VerificationBadge({ status, showHelp }: { status: string; showHelp?: boolean }) {
  const m = MAP[status as keyof typeof MAP] ?? MAP.pending_review;
  return (
    <span className="inline-flex items-center gap-2">
      <Badge tone={m.tone} title={m.help} data-testid="verification-badge"><m.Icon className="h-3 w-3" aria-hidden />{m.label}</Badge>
      {showHelp && <span className="text-xs text-fg-subtle">{m.help}</span>}
    </span>
  );
}
export function DifficultyBadge({ level }: { level?: string }) {
  if (!level) return null;
  const dots = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 }[level] ?? 2;
  return (
    <Badge title={`Learning difficulty: ${level}`}>
      <span className="flex gap-0.5" aria-hidden>{[1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= dots ? "bg-accent" : "bg-border-strong"}`} />)}</span>
      <span className="capitalize">{level}</span>
    </Badge>
  );
}
