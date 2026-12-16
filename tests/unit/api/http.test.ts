import { describe, expect, it } from "vitest";
import { listQuery } from "@/lib/api/http";
import { toCSV } from "@/lib/export/formats";

const items = [
  { id: "a", name: "Beta", difficulty: "beginner", methodIds: ["m1", "m2"], industries: [{ id: "i1" }] },
  { id: "b", name: "Alpha", difficulty: "advanced", methodIds: ["m2"], industries: [{ id: "i2" }] },
  { id: "c", name: "Gamma", difficulty: "beginner", methodIds: [], industries: [] },
];
const q = (s: string) => listQuery(items, new URLSearchParams(s));

describe("API list query", () => {
  it("paginates", () => {
    const r = q("pageSize=2&page=2");
    expect(r.items.map((x) => x.id)).toEqual(["c"]);
    expect(r.meta).toMatchObject({ total: 3, page: 2, pageSize: 2, pageCount: 2 });
  });
  it("filters scalars, arrays and arrays of linked objects", () => {
    expect(q("difficulty=beginner").meta.total).toBe(2);
    expect(q("methodIds=m2").items.map((x) => x.id)).toEqual(["a", "b"]);
    expect(q("industries=i2").items.map((x) => x.id)).toEqual(["b"]);
  });
  it("sorts ascending and descending", () => {
    expect(q("sort=name").items.map((x) => x.name)).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(q("sort=-name").items.map((x) => x.name)).toEqual(["Gamma", "Beta", "Alpha"]);
  });
  it("supports text search and sparse fieldsets", () => {
    expect(q("q=alp&fields=id,name").items).toEqual([{ id: "b", name: "Alpha" }]);
  });
  it("clamps page size", () => {
    expect(q("pageSize=100000").meta.pageSize).toBe(500);
  });
});

describe("CSV export", () => {
  it("quotes cells with commas, quotes and newlines; joins arrays with |", () => {
    const csv = toCSV([{ id: "x", name: 'He said "hi", ok', tags: ["a", "b"] }]);
    expect(csv.split("\n")[0]).toBe("id,name,tags");
    expect(csv).toContain('"He said ""hi"", ok"');
    expect(csv).toContain("a|b");
  });
});
