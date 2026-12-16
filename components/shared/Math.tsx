import katex from "katex";

/** Server-renderable KaTeX. Invalid LaTeX degrades to the source text instead of throwing. */
export function MathTex({ tex, display = false, className }: { tex: string; display?: boolean; className?: string }) {
  let html: string;
  try {
    html = katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
  } catch {
    html = tex;
  }
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
