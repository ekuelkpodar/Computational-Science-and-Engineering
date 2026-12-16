import { describe, expect, it } from "vitest";
import { createIndex, highlight, runSearch } from "@/lib/search/engine";
import { expandQuery, tokenize } from "@/lib/search/synonyms";
import type { SearchDoc } from "@/lib/search/documents";

const doc = (id: string, t: string, n: string, s: string, a = "", k = ""): SearchDoc => ({ id, t, n, s, a, k, x: "", u: `/${t}s/${id}`, f: {} });
const docs = [
  doc("discipline-computational-fluid-dynamics", "discipline", "Computational fluid dynamics", "Numerical simulation of fluid flow and turbulence.", "CFD", "navier-stokes turbulence"),
  doc("discipline-agent-based-modeling", "discipline", "Agent-based modeling", "Simulating individual agents and emergent behavior.", "ABM", "agents emergence"),
  doc("method-network-modeling", "method", "Network modeling", "Graphs, centrality and community detection.", "", "graph centrality"),
  doc("problem-optimize-delivery-routes", "problem", "Optimize delivery routes", "Plan vehicle routes for a fleet.", "", "routing vehicle logistics"),
];
const ms = createIndex(docs);

describe("search engine", () => {
  it("finds by acronym", () => {
    expect(runSearch(ms, "CFD")[0].id).toBe("discipline-computational-fluid-dynamics");
    expect(runSearch(ms, "abm")[0].id).toBe("discipline-agent-based-modeling");
  });
  it("tolerates typos (fuzzy)", () => {
    expect(runSearch(ms, "turbulance").map((h) => h.id)).toContain("discipline-computational-fluid-dynamics");
  });
  it("matches prefixes", () => {
    expect(runSearch(ms, "centr").map((h) => h.id)).toContain("method-network-modeling");
  });
  it("expands synonyms so 'truck' finds routing problems", () => {
    expect(runSearch(ms, "truck").map((h) => h.id)).toContain("problem-optimize-delivery-routes");
  });
  it("ranks exact name matches first", () => {
    expect(runSearch(ms, "Network modeling")[0].id).toBe("method-network-modeling");
  });
  it("filters by type", () => {
    const hits = runSearch(ms, "simulation", { types: ["discipline"] });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => h.t === "discipline")).toBe(true);
  });
  it("returns nothing for an empty query", () => {
    expect(runSearch(ms, "   ")).toEqual([]);
  });
});

describe("highlight", () => {
  it("splits text into hit/non-hit segments case-insensitively", () => {
    expect(highlight("Fluid flow and FLUID", ["fluid"])).toEqual([
      { text: "Fluid", hit: true }, { text: " flow and ", hit: false }, { text: "FLUID", hit: true },
    ]);
  });
  it("escapes regex characters", () => {
    expect(() => highlight("a+b (c)", ["a+b", "(c"])).not.toThrow();
  });
});

describe("synonyms", () => {
  it("tokenizes and removes stopwords", () => {
    expect(tokenize("How do I optimize the trucks?")).toEqual(expect.arrayContaining(["optimize", "trucks"]));
    expect(tokenize("How do I optimize the trucks?")).not.toContain("the");
  });
  it("expands known terms", () => {
    expect(expandQuery("truck").expansions).toEqual(expect.arrayContaining(["routing"]));
  });
});
