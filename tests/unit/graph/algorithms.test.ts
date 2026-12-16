import { describe, expect, it } from "vitest";
import { buildGraphIndex, shortestPath, toGraphML } from "@/lib/graph/algorithms";
import type { CompactGraph } from "@/lib/graph/compact";

const g = {
  nodeTypes: ["discipline"], relTypes: ["RELATED_TO"], groups: [],
  nodes: [["a", "A", 0, -1], ["b", "B", 0, -1], ["c", "C", 0, -1], ["d", "D", 0, -1], ["e", "E", 0, -1]],
  edges: [[0, 1, 0], [1, 2, 0], [2, 3, 0], [0, 3, 0]],
} as unknown as CompactGraph;

describe("graph algorithms", () => {
  const idx = buildGraphIndex(g);
  it("indexes ids and builds undirected adjacency", () => {
    expect(idx.byId.get("c")).toBe(2);
    expect(idx.neighbors(0).sort()).toEqual([1, 3]);
    expect(idx.neighbors(3).sort()).toEqual([0, 2]);
  });
  it("finds a shortest path with BFS", () => {
    expect(shortestPath(idx, 0, 2)).toHaveLength(3);
    expect(shortestPath(idx, 0, 0)).toEqual([0]);
    expect(shortestPath(idx, 1, 3)).toHaveLength(3);
  });
  it("returns null when unreachable", () => {
    expect(shortestPath(idx, 0, 4)).toBeNull();
  });
  it("serializes valid, escaped GraphML", () => {
    const xml = toGraphML([{ id: "x", label: "A & <B>", type: "t" }], [{ source: "x", target: "x", rel: "R", explanation: 'say "hi"' }]);
    expect(xml).toContain("<graphml");
    expect(xml).toContain("A &amp; &lt;B&gt;");
    expect(xml).toContain("say &quot;hi&quot;");
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
    expect(doc.getElementsByTagName("node")).toHaveLength(1);
  });
});
