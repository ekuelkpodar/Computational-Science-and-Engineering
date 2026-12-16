import type { ReferenceRecord } from "@/lib/content/types";
import { Badge } from "@/components/ui/primitives";

export function ReferenceItem({ r }: { r: ReferenceRecord }) {
  const v = r.verification;
  return (
    <li id={r.id} className="text-sm leading-relaxed">
      <span className="text-fg">{r.authors.length ? `${r.authors.slice(0, 4).join(", ")}${r.authors.length > 4 ? " et al." : ""}` : ""}{r.year ? ` (${r.year}). ` : r.authors.length ? ". " : ""}</span>
      <cite className="font-medium not-italic text-fg">{r.title}</cite>
      {(r.venue || r.publisher) && <span className="text-fg-muted">. {r.venue ?? r.publisher}</span>}
      {r.doi && <> · <a className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" href={`https://doi.org/${r.doi}`} rel="noopener noreferrer" target="_blank">doi:{r.doi}</a></>}
      {!r.doi && r.url && <> · <a className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" href={r.url} rel="noopener noreferrer" target="_blank">link</a></>}
      <span className="ml-2 inline-flex flex-wrap gap-1 align-middle">
        <Badge tone="muted">{r.type}{r.peerReviewed ? " · peer-reviewed" : ""}</Badge>
        {v.status === "verified" && <Badge tone="success" title={`Matched in Crossref${v.matchedDoi ? ` (${v.matchedDoi})` : ""}`}>existence verified</Badge>}
        {v.status === "unverified" && <Badge tone="warning" title={v.note ?? "No confident Crossref match"}>not matched</Badge>}
        {v.status === "not_checked" && <Badge tone="muted">not yet checked</Badge>}
      </span>
    </li>
  );
}
export function ReferenceList({ refs }: { refs: ReferenceRecord[] }) {
  if (!refs.length) return <p className="text-sm text-fg-subtle">No references recorded yet.</p>;
  return <ol className="list-decimal space-y-2 pl-5 marker:text-fg-subtle">{refs.map((r) => <ReferenceItem key={r.id} r={r} />)}</ol>;
}
