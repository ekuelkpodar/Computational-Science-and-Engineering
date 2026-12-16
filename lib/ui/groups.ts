/** Visual identity of the seven scientific groups (color tokens are Tailwind palette names). */
export const GROUP_STYLES: Record<string, { color: string; dot: string; soft: string; text: string; border: string; hex: string }> = {
  "group-fundamental": { color: "indigo", dot: "bg-indigo-500", soft: "bg-indigo-50 dark:bg-indigo-950/40", text: "text-indigo-700 dark:text-indigo-300", border: "border-indigo-200 dark:border-indigo-900", hex: "#6366f1" },
  "group-physical": { color: "blue", dot: "bg-blue-500", soft: "bg-blue-50 dark:bg-blue-950/40", text: "text-blue-700 dark:text-blue-300", border: "border-blue-200 dark:border-blue-900", hex: "#3b82f6" },
  "group-life": { color: "emerald", dot: "bg-emerald-500", soft: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-300", border: "border-emerald-200 dark:border-emerald-900", hex: "#10b981" },
  "group-medical": { color: "rose", dot: "bg-rose-500", soft: "bg-rose-50 dark:bg-rose-950/40", text: "text-rose-700 dark:text-rose-300", border: "border-rose-200 dark:border-rose-900", hex: "#f43f5e" },
  "group-engineering": { color: "amber", dot: "bg-amber-500", soft: "bg-amber-50 dark:bg-amber-950/40", text: "text-amber-800 dark:text-amber-300", border: "border-amber-200 dark:border-amber-900", hex: "#f59e0b" },
  "group-social": { color: "violet", dot: "bg-violet-500", soft: "bg-violet-50 dark:bg-violet-950/40", text: "text-violet-700 dark:text-violet-300", border: "border-violet-200 dark:border-violet-900", hex: "#8b5cf6" },
  "group-complex": { color: "teal", dot: "bg-teal-500", soft: "bg-teal-50 dark:bg-teal-950/40", text: "text-teal-700 dark:text-teal-300", border: "border-teal-200 dark:border-teal-900", hex: "#14b8a6" },
};
export const groupStyle = (id: string) => GROUP_STYLES[id] ?? GROUP_STYLES["group-fundamental"];
