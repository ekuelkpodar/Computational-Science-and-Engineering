import { describe, expect, it } from "vitest";
import { aggregateRecommendations, explainMatch, matchProblems, stem, type MatchableProblem } from "@/lib/recommendations/problem-matcher";

const p = (over: Partial<MatchableProblem> & { id: string; title: string }): MatchableProblem => ({
  slug: over.id.replace("problem-", ""), theme: "t", synonyms: [], keywords: [], description: "", approaches: [], algorithms: [], disciplineIds: [], methodIds: [], ...over,
});
const problems = [
  p({ id: "problem-optimize-delivery-routes", title: "Optimize delivery routes", synonyms: ["plan truck routes", "vehicle routing"], keywords: ["routing", "logistics", "fleet"], disciplineIds: ["discipline-computational-logistics"], methodIds: ["method-optimization"] }),
  p({ id: "problem-predict-future-demand", title: "Predict future demand", synonyms: ["forecast sales"], keywords: ["forecasting", "time series"], disciplineIds: ["discipline-computational-forecasting"], methodIds: ["method-time-series-analysis"] }),
  p({ id: "problem-model-epidemic-spread", title: "Model epidemic spread", synonyms: ["how diseases spread"], keywords: ["contagion", "sir"], disciplineIds: ["discipline-computational-epidemiology"], methodIds: ["method-network-modeling"] }),
];

describe("problem matcher", () => {
  it("is deterministic", () => {
    expect(matchProblems("How do I optimize truck deliveries?", problems)).toEqual(matchProblems("How do I optimize truck deliveries?", problems));
  });
  it("matches natural-language questions to the right problem", () => {
    expect(matchProblems("How do I optimize truck deliveries?", problems)[0].problem.id).toBe("problem-optimize-delivery-routes");
    expect(matchProblems("forecast next month's sales", problems)[0].problem.id).toBe("problem-predict-future-demand");
    expect(matchProblems("how does a disease spread", problems)[0].problem.id).toBe("problem-model-epidemic-spread");
  });
  it("explains every match", () => {
    const [m] = matchProblems("optimize delivery routes", problems);
    expect(m.reasons.length).toBeGreaterThan(0);
    expect(explainMatch(m)).toMatch(/route|deliver|optimiz/i);
  });
  it("aggregates recommended disciplines and methods", () => {
    const agg = aggregateRecommendations(matchProblems("optimize truck delivery routes", problems));
    expect(JSON.stringify(agg)).toContain("discipline-computational-logistics");
  });
  it("returns nothing for stopword-only input", () => {
    expect(matchProblems("how do i the", problems)).toEqual([]);
  });
  it("stems common suffixes", () => {
    expect(stem("deliveries")).toBe("delivery");
    expect(stem("routes")).toBe("route");
    expect(stem("routing")).toBe("rout");
  });
});
