# Knowledge Graph

## Construction
`content:build` derives typed, explained edges from the structured fields of each record and adds any hand-written edges from `content/relationships/`.

| Source field | Edge | Explanation |
|---|---|---|
| category.groupId | category `PART_OF` group | generated sentence naming both |
| discipline.primaryCategoryId / categoryIds | discipline `SUBFIELD_OF` / `PART_OF` category | "primary home" vs "cross-listed" |
| discipline.industries[] | discipline `APPLIED_IN` industry | **the author's own explanation** |
| discipline.relatedDisciplines[] | `RELATED_TO` | **the author's own explanation** |
| discipline.methodIds / conceptIds / mathematicalFoundationIds / toolIds | `USES_METHOD`, `PART_OF`, `BASED_ON`, `IMPLEMENTED_BY` | generated from both records |
| method.techniques | algorithm `PART_OF` method | technique description |
| math → method/discipline | `PREREQUISITE_OF` | generated |
| problem.disciplineIds / methodIds | `ADDRESSES` / `USES_METHOD` | generated |
| principle.examples[] | discipline `SHARES_PRINCIPLE_WITH` principle | **author's "how it appears"** |
| industry applications | industry `HAS_APPLICATION` application | application explanation |

Taxonomy IDs that were merged or reclassified are resolved to their canonical record. Edges whose endpoint has no record yet are not published, and the build reports how many were dropped. Duplicate edges are collapsed.

## Explorer (`/graph`)
- **Ten views:** complete taxonomy, category hierarchy, discipline relationships, method relationships, industry relationships, mathematical dependencies, learning prerequisites, cross-industry applications, concept relationships and software ecosystem.
- **Progressive loading.** Each view starts with a capped, readable set (the most-connected nodes plus structural anchors). "Load more" adds 150 nodes at a time, and focus mode (`/graph?focus=<id>`) loads one neighbourhood.
- **Interaction:** zoom, pan and drag; search; type and relationship filters; expand (double-click or button) and collapse; highlighting of neighbours; shortest path (breadth-first search); edge explanations, fetched from `/api/v1/relationships`; info panel with a link to the record; compare; fullscreen; and reset.
- **Export:** PNG (Cytoscape), JSON (visible subgraph) and GraphML (`lib/graph/algorithms.ts#toGraphML`), readable by Gephi, yEd, Cytoscape desktop and NetworkX.
- **Accessibility.** A list view gives a table of visible nodes and edges with explanations, usable from the keyboard and by screen readers.

## API
- `/api/v1/graph`: the whole compact graph (`{nodeTypes, relTypes, groups, nodes:[id,label,type,group], edges:[s,t,rel]}`).
- `/api/v1/graph?focus=<id>&depth=1|2`: a neighbourhood with full edge objects.
- `/api/v1/relationships?source=&target=&entity=&type=`: paginated edges with explanations.
- `/api/v1/export?format=graphml|jsonld|turtle`: the full graph in standard formats.
