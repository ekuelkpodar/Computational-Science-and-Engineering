import { describe, expect, it } from "vitest";
import { KARATE_CLUB, betweennessCentrality, closenessCentrality, degreeCentrality, eigenvectorCentrality, pageRank, pathGraph, rankNodes, starGraph } from "@/lib/simulations/centrality";
import { componentSizes } from "@/lib/simulations/graph";
import { erdosRenyiSeeded, giantComponentFraction, giantComponentTheory } from "@/lib/simulations/randomGraph";
import { barabasiAlbert, powerLawMLE, powerLawSlope } from "@/lib/simulations/preferentialAttachment";

describe("centrality", () => {
  it("betweenness of P5 is [0,3,4,3,0]", () => {
    expect(betweennessCentrality(pathGraph(5))).toEqual([0, 3, 4, 3, 0]);
  });
  it("star graph: centre has max degree, betweenness C(n−1,2), closeness 1", () => {
    const g = starGraph(8);
    expect(degreeCentrality(g)[0]).toBe(8);
    expect(betweennessCentrality(g)[0]).toBe(28);
    expect(betweennessCentrality(g, true)[0]).toBeCloseTo(1, 12);
    expect(closenessCentrality(g)[0]).toBeCloseTo(1, 12);
  });
  it("karate club: 78 edges; nodes 34 and 1 have the highest degree and betweenness", () => {
    expect(KARATE_CLUB.edges.length).toBe(78);
    const d = degreeCentrality(KARATE_CLUB);
    expect(d[33]).toBe(17);
    expect(d[0]).toBe(16);
    expect(rankNodes(d).slice(0, 2)).toEqual([33, 0]);
    const b = betweennessCentrality(KARATE_CLUB, true);
    expect(rankNodes(b).slice(0, 2).sort()).toEqual([0, 33]);
    // Reference value (NetworkX): normalised betweenness of node 1 ≈ 0.4376
    expect(b[0]).toBeCloseTo(0.4376, 3);
  });
  it("karate club eigenvector and PageRank top nodes are 34 and 1", () => {
    const ev = eigenvectorCentrality(KARATE_CLUB).values;
    expect(rankNodes(ev).slice(0, 2)).toEqual([33, 0]);
    const pr = pageRank(KARATE_CLUB).values;
    expect(pr.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(rankNodes(pr).slice(0, 2)).toEqual([33, 0]);
  });
});

describe("Erdős–Rényi", () => {
  it("has the expected number of edges", () => {
    const n = 2000;
    const p = 0.002;
    const g = erdosRenyiSeeded(n, p, 1);
    const expected = (p * n * (n - 1)) / 2;
    expect(Math.abs(g.edges.length - expected)).toBeLessThan(4 * Math.sqrt(expected));
  });
  it("giant component appears above ⟨k⟩ = 1", () => {
    const n = 4000;
    const below = giantComponentFraction(erdosRenyiSeeded(n, 0.5 / (n - 1), 2));
    const above = giantComponentFraction(erdosRenyiSeeded(n, 2 / (n - 1), 3));
    expect(below).toBeLessThan(0.02);
    expect(above).toBeGreaterThan(0.7);
    expect(Math.abs(above - giantComponentTheory(2))).toBeLessThan(0.04);
    expect(giantComponentTheory(0.9)).toBe(0);
  });
  it("component sizes sum to n", () => {
    const g = erdosRenyiSeeded(500, 0.003, 4);
    expect(componentSizes(g).reduce((a, b) => a + b, 0)).toBe(500);
  });
});

describe("Barabási–Albert", () => {
  it("is heavy-tailed with exponent near 3", () => {
    const s = barabasiAlbert(10000, 2, 11);
    const mean = s.degree.reduce((a, b) => a + b, 0) / s.n;
    expect(mean).toBeCloseTo(4, 1);
    expect(Math.max(...s.degree)).toBeGreaterThan(15 * mean);
    const gamma = powerLawMLE(s.degree, 4);
    expect(gamma).toBeGreaterThan(2.5);
    expect(gamma).toBeLessThan(3.5);
    const { slope } = powerLawSlope(s.degree);
    expect(slope).toBeLessThan(-2.3);
    expect(slope).toBeGreaterThan(-3.7);
  });
});
