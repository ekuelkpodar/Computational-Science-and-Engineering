import type { Equation } from "@/schemas";
import { MathTex } from "./Math";
export function EquationBlock({ eq }: { eq: Equation }) {
  return (
    <figure className="rounded-xl border border-border bg-surface p-4">
      <figcaption className="text-sm font-semibold text-fg">{eq.name}</figcaption>
      <div className="my-3 overflow-x-auto text-fg"><MathTex tex={eq.latex} display /></div>
      <p className="text-sm text-fg-muted">{eq.description}</p>
      {eq.variables.length > 0 && (
        <dl className="mt-3 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          {eq.variables.map((v) => (
            <div key={v.symbol} className="contents"><dt className="text-fg"><MathTex tex={v.symbol} /></dt><dd className="text-fg-muted">{v.meaning}</dd></div>
          ))}
        </dl>
      )}
    </figure>
  );
}
