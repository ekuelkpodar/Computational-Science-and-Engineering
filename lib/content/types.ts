/** Types of the compiled knowledge base (generated/kb.json), shared by static and PostgreSQL modes. */
import type * as S from "@/schemas";

export type EntityType =
  | "group" | "category" | "discipline" | "concept" | "math" | "method" | "algorithm" | "industry" | "application"
  | "problem" | "tool" | "dataset" | "project" | "path" | "principle" | "engine" | "reference";

export type ReferenceRecord = S.ReferenceInput & {
  id: string;
  verification: { status: "verified" | "unverified" | "not_checked"; checkedAt?: string; matchedDoi?: string; matchedTitle?: string; score?: number; note?: string };
  citedBy: string[];
};

type Derived = { referenceIds: string[] };
export type GroupRec = S.Group & { disciplineCount: number; conceptCount: number };
export type CategoryRec = S.Category & Derived & { disciplineIds: string[]; primaryDisciplineIds: string[]; conceptCount: number; groupName: string };
export type DisciplineRec = S.Discipline & Derived & { groupId: string; applicationIds: string[]; problemIds: string[]; projectIds: string[]; principleIds: string[]; datasetIds: string[] };
export type ConceptRec = S.Concept & Derived;
export type MethodRec = S.Method & Derived & { disciplineIds: string[]; problemIds: string[] };
export type AlgorithmRec = S.Method["techniques"][number] & { methodId: string; slug: string };
export type MathRec = S.MathFoundation & { disciplineIds: string[]; methodIds: string[] };
export type EngineRec = S.Engine & { disciplineIds: string[] };
export type IndustryRec = Omit<S.Industry, "applications"> & { applicationIds: string[]; disciplineIds: string[]; problemIds: string[] };
export type ApplicationRec = S.Application & { industryId: string; slug: string };
export type ProblemRec = S.Problem;
export type ToolRec = S.Tool;
export type DatasetRec = S.Dataset;
export type ProjectRec = S.Project;
export type PathRec = S.LearningPath & Derived;
export type PrincipleRec = S.Principle;
export type RelationshipRec = S.Relationship & { derived: boolean };

export type KnowledgeBase = {
  version: string;
  generatedAt: string;
  groups: GroupRec[];
  categories: CategoryRec[];
  disciplines: DisciplineRec[];
  concepts: ConceptRec[];
  math: MathRec[];
  methods: MethodRec[];
  algorithms: AlgorithmRec[];
  engines: EngineRec[];
  industries: IndustryRec[];
  applications: ApplicationRec[];
  problems: ProblemRec[];
  tools: ToolRec[];
  datasets: DatasetRec[];
  projects: ProjectRec[];
  paths: PathRec[];
  principles: PrincipleRec[];
  references: ReferenceRecord[];
  relationships: RelationshipRec[];
  importMapping: { sourceCategory: string; sourceName: string; resolution: string; targetId: string; reason?: string }[];
  aliases: Record<string, string>; // alias slug -> canonical entity id
  buildIssues: { level: "error" | "warning"; file: string; id?: string; message: string }[];
};

export type AnyEntity = { id: string; name?: string; title?: string; slug?: string };
