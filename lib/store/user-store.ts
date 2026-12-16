"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/** Local-only user state (no authentication): bookmarks, learning progress, comparisons, recent searches. */
export type Bookmark = { id: string; name: string; href: string; type: string; savedAt: string };
export type SavedComparison = { ids: string[]; names: string[]; savedAt: string };
type PathProgress = { completed: string[]; lastStepId?: string; startedAt: string; updatedAt: string };

type State = {
  bookmarks: Bookmark[];
  progress: Record<string, PathProgress>;
  comparisons: SavedComparison[];
  recentSearches: string[];
  toggleBookmark: (b: Omit<Bookmark, "savedAt">) => void;
  isBookmarked: (id: string) => boolean;
  toggleStep: (pathId: string, stepId: string) => void;
  resetPath: (pathId: string) => void;
  saveComparison: (ids: string[], names: string[]) => void;
  removeComparison: (index: number) => void;
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;
  importState: (data: Partial<Pick<State, "bookmarks" | "progress" | "comparisons">>) => void;
};

export const useUserStore = create<State>()(
  persist(
    (set, get) => ({
      bookmarks: [],
      progress: {},
      comparisons: [],
      recentSearches: [],
      toggleBookmark: (b) =>
        set((s) => (s.bookmarks.some((x) => x.id === b.id) ? { bookmarks: s.bookmarks.filter((x) => x.id !== b.id) } : { bookmarks: [{ ...b, savedAt: new Date().toISOString() }, ...s.bookmarks] })),
      isBookmarked: (id) => get().bookmarks.some((b) => b.id === id),
      toggleStep: (pathId, stepId) =>
        set((s) => {
          const now = new Date().toISOString();
          const p = s.progress[pathId] ?? { completed: [], startedAt: now, updatedAt: now };
          const completed = p.completed.includes(stepId) ? p.completed.filter((x) => x !== stepId) : [...p.completed, stepId];
          return { progress: { ...s.progress, [pathId]: { ...p, completed, lastStepId: stepId, updatedAt: now } } };
        }),
      resetPath: (pathId) => set((s) => { const p = { ...s.progress }; delete p[pathId]; return { progress: p }; }),
      saveComparison: (ids, names) => set((s) => ({ comparisons: [{ ids, names, savedAt: new Date().toISOString() }, ...s.comparisons.filter((c) => c.ids.join() !== ids.join())].slice(0, 20) })),
      removeComparison: (i) => set((s) => ({ comparisons: s.comparisons.filter((_, j) => j !== i) })),
      addRecentSearch: (q) => set((s) => ({ recentSearches: [q, ...s.recentSearches.filter((x) => x !== q)].slice(0, 8) })),
      clearRecentSearches: () => set({ recentSearches: [] }),
      importState: (data) => set((s) => ({ bookmarks: data.bookmarks ?? s.bookmarks, progress: data.progress ?? s.progress, comparisons: data.comparisons ?? s.comparisons })),
    }),
    { name: "cse-atlas-user", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

/** True after the first client render — use to avoid hydration mismatches with persisted state. */
import { useSyncExternalStore } from "react";
const noopSubscribe = () => () => {};
export function useHydrated() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
