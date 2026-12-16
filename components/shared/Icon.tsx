import * as Lucide from "lucide-react";
import type { LucideProps } from "lucide-react";

/** Render a lucide icon by its PascalCase name (server component; falls back to a neutral icon). */
export function Icon({ name, ...props }: { name?: string } & LucideProps) {
  const Cmp = (name && (Lucide as unknown as Record<string, React.ComponentType<LucideProps>>)[name]) || Lucide.Hexagon;
  return <Cmp aria-hidden {...props} />;
}
