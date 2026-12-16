/**
 * Zod schemas for every content record in the CSE Atlas knowledge base.
 * These schemas are the single source of truth for content validation,
 * the build pipeline and the API.
 */
import { z } from "zod";

export const VERIFICATION_STATUSES = ["verified", "partially_verified", "pending_review", "needs_correction", "archived"] as const;
export const verificationStatus = z.enum(VERIFICATION_STATUSES);
export const DIFFICULTIES = ["beginner", "intermediate", "advanced", "expert"] as const;
export const difficulty = z.enum(DIFFICULTIES);

const nonEmpty = z.string().trim().min(1);
const text = (min: number) => z.string().trim().min(min);
const idOf = (prefix: string) => z.string().regex(new RegExp(`^${prefix}-[a-z0-9]+(-[a-z0-9]+)*$`), `must be a ${prefix}-<slug> id`);
export const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug must be lowercase kebab-case");

export const referenceSchema = z.object({
  title: nonEmpty,
  authors: z.array(nonEmpty).default([]),
  year: z.number().int().min(1600).max(2027).optional(),
  type: z.enum(["book", "article", "review", "report", "documentation", "preprint", "course", "website", "standard"]),
  venue: z.string().optional(),
  publisher: z.string().optional(),
  doi: z.string().regex(/^10\.\d{4,9}\/\S+$/, "DOI must look like 10.xxxx/yyy").optional(),
  url: z.string().url().optional(),
  peerReviewed: z.boolean().optional(),
});
export type ReferenceInput = z.infer<typeof referenceSchema>;

export const equationSchema = z.object({
  name: nonEmpty,
  latex: nonEmpty,
  description: text(10),
  variables: z.array(z.object({ symbol: nonEmpty, meaning: nonEmpty })).default([]),
});

export const learningResourceSchema = z.object({
  title: nonEmpty,
  type: z.enum(["book", "course", "documentation", "tutorial", "website", "video", "paper"]),
  provider: z.string().optional(),
  authors: z.array(z.string()).optional(),
  url: z.string().url().optional(),
});

const meta = {
  keywords: z.array(nonEmpty).default([]),
  verificationStatus: verificationStatus.default("pending_review"),
  lastReviewed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default("2026-12-16"),
  contentVersion: z.number().int().min(1).default(1),
};

export const explainedLink = (prefix: string) => z.object({ id: idOf(prefix), explanation: text(20) });

// ---------------------------------------------------------------- groups
export const groupSchema = z.object({
  id: idOf("group"),
  key: nonEmpty,
  name: nonEmpty,
  slug,
  color: nonEmpty,
  icon: nonEmpty,
  summary: text(40),
  description: text(120),
  categoryIds: z.array(idOf("category")).min(1),
});

// ---------------------------------------------------------------- categories
export const categorySchema = z.object({
  id: idOf("category"),
  number: z.number().int().min(1).max(40),
  slug,
  name: nonEmpty,
  groupId: idOf("group"),
  icon: nonEmpty,
  classification: text(10),
  definition: text(60),
  introduction: text(250),
  technicalOverview: text(400),
  whyItMatters: text(150),
  problemsAddressed: z.array(text(10)).min(4),
  mathematicalFoundationIds: z.array(idOf("math")).min(3),
  methodIds: z.array(idOf("method")).min(3),
  industryIds: z.array(idOf("industry")).min(3),
  applications: z.array(text(10)).min(4),
  relatedCategoryIds: z.array(idOf("category")).min(2),
  learningRecommendations: z.array(text(15)).min(3),
  references: z.array(referenceSchema).min(1),
  ...meta,
});

// ---------------------------------------------------------------- disciplines
export const disciplineSchema = z.object({
  id: idOf("discipline"),
  slug,
  name: nonEmpty,
  acronym: z.string().optional(),
  aliases: z.array(nonEmpty).default([]),
  primaryCategoryId: idOf("category"),
  categoryIds: z.array(idOf("category")).min(1),
  summary: text(60),
  beginnerExplanation: text(250),
  technicalExplanation: text(550),
  studies: text(40),
  uses: z.array(text(10)).min(3),
  problemsSolved: z.array(text(10)).min(3),
  buildIdeas: z.array(text(10)).min(2),
  inputs: z.array(nonEmpty).min(2),
  outputs: z.array(nonEmpty).min(2),
  howItWorks: z.object({ inputs: text(10), model: text(10), processing: text(10), outputs: text(10) }),
  conceptIds: z.array(idOf("concept")).min(3),
  mathematicalFoundationIds: z.array(idOf("math")).min(2),
  algorithms: z.array(nonEmpty).min(2),
  models: z.array(nonEmpty).min(1),
  methodIds: z.array(idOf("method")).min(2),
  industries: z.array(explainedLink("industry")).min(2),
  applications: z.array(text(10)).min(3),
  toolIds: z.array(idOf("tool")).min(2),
  datasets: z.array(nonEmpty).min(1),
  relatedDisciplines: z.array(explainedLink("discipline")).min(3),
  prerequisites: z.array(nonEmpty).min(2),
  prerequisiteIds: z.array(z.string().regex(/^(math|discipline|method)-[a-z0-9-]+$/)).default([]),
  limitations: z.array(text(15)).min(2),
  difficulty,
  careers: z.array(nonEmpty).min(2),
  computationalRequirements: text(20),
  learningResources: z.array(learningResourceSchema).min(1),
  references: z.array(referenceSchema).min(1),
  equations: z.array(equationSchema).default([]),
  engineIds: z.array(idOf("engine")).default([]),
  ...meta,
});

// ---------------------------------------------------------------- concepts
export const conceptSchema = z.object({
  id: idOf("concept"),
  slug,
  name: nonEmpty,
  aliases: z.array(nonEmpty).default([]),
  conceptType: z.enum(["concept", "equation", "law", "model", "algorithm", "quantity", "theorem", "technique", "phenomenon", "data-structure", "principle"]).default("concept"),
  parentDisciplineIds: z.array(idOf("discipline")).default([]),
  plainDefinition: text(40),
  scientificDefinition: text(60),
  purpose: text(30),
  howItWorks: text(60),
  whyItMatters: text(30),
  example: text(30),
  industryIds: z.array(idOf("industry")).default([]),
  relatedConceptIds: z.array(idOf("concept")).default([]),
  methodIds: z.array(idOf("method")).default([]),
  mathematicalRepresentation: equationSchema.optional(),
  limitations: z.string().optional(),
  references: z.array(referenceSchema).default([]),
  difficulty: difficulty.default("intermediate"),
  ...meta,
});

// ---------------------------------------------------------------- methods
export const techniqueSchema = z.object({
  id: idOf("algorithm"),
  name: nonEmpty,
  description: text(40),
  useCase: text(15),
  complexity: z.string().optional(),
});
export const methodSchema = z.object({
  id: idOf("method"),
  number: z.number().int(),
  slug,
  name: nonEmpty,
  icon: nonEmpty,
  definition: text(60),
  whatItDoes: text(80),
  whenToUse: z.array(text(10)).min(3),
  whenNotToUse: z.array(text(10)).min(2),
  requiredData: z.array(nonEmpty).min(2),
  assumptions: z.array(text(10)).min(2),
  mathematicalFoundationIds: z.array(idOf("math")).min(1),
  costConsiderations: text(40),
  outputs: z.array(nonEmpty).min(2),
  applications: z.array(text(10)).min(4),
  industryIds: z.array(idOf("industry")).min(3),
  toolIds: z.array(idOf("tool")).min(2),
  educationalExamples: z.array(text(10)).min(2),
  techniques: z.array(techniqueSchema).min(4),
  relatedMethodIds: z.array(idOf("method")).min(2),
  equations: z.array(equationSchema).default([]),
  references: z.array(referenceSchema).min(1),
  difficulty,
  ...meta,
});

// ---------------------------------------------------------------- mathematics
export const mathSchema = z.object({
  id: idOf("math"),
  slug,
  name: nonEmpty,
  summary: text(40),
  explanation: text(120),
  usedFor: z.array(text(5)).min(2),
  prerequisiteIds: z.array(idOf("math")).default([]),
  equations: z.array(equationSchema).default([]),
  learningResources: z.array(learningResourceSchema).default([]),
  difficulty,
  ...meta,
});

// ---------------------------------------------------------------- engines
export const engineSchema = z.object({
  id: idOf("engine"),
  slug,
  name: nonEmpty,
  status: z.enum(["proposed", "prototype", "implemented"]).default("proposed"),
  purpose: text(40),
  description: text(80),
  inputs: z.array(nonEmpty).min(2),
  outputs: z.array(nonEmpty).min(2),
  methodIds: z.array(idOf("method")).min(1),
  modelFamilies: z.array(nonEmpty).min(1),
  validationRequirements: z.array(nonEmpty).min(1),
  computationalRequirements: text(20),
  ...meta,
});

// ---------------------------------------------------------------- industries
export const applicationSchema = z.object({
  id: idOf("application"),
  title: nonEmpty,
  disciplineId: idOf("discipline"),
  explanation: text(40),
  description: text(40),
  method: text(10),
  methodIds: z.array(idOf("method")).default([]),
  inputs: z.array(nonEmpty).min(2),
  outputs: z.array(nonEmpty).min(2),
  toolIds: z.array(idOf("tool")).default([]),
});
export const industrySchema = z.object({
  id: idOf("industry"),
  number: z.number().int(),
  slug,
  name: nonEmpty,
  icon: nonEmpty,
  overview: text(200),
  problems: z.array(text(10)).min(4),
  datasets: z.array(nonEmpty).min(3),
  models: z.array(nonEmpty).min(3),
  methodIds: z.array(idOf("method")).min(3),
  toolIds: z.array(idOf("tool")).min(3),
  implementationIdeas: z.array(text(10)).min(3),
  researchOpportunities: z.array(text(10)).min(2),
  relatedIndustries: z.array(explainedLink("industry")).min(2),
  applications: z.array(applicationSchema).min(5),
  ...meta,
});

// ---------------------------------------------------------------- problems
export const problemSchema = z.object({
  id: idOf("problem"),
  slug,
  title: nonEmpty,
  theme: nonEmpty,
  description: text(80),
  synonyms: z.array(nonEmpty).min(2),
  disciplineIds: z.array(idOf("discipline")).min(2),
  methodIds: z.array(idOf("method")).min(1),
  approaches: z.array(text(10)).min(2),
  algorithms: z.array(nonEmpty).min(2),
  inputs: z.array(nonEmpty).min(2),
  outputs: z.array(nonEmpty).min(2),
  dataRequirements: text(20),
  toolIds: z.array(idOf("tool")).min(2),
  metrics: z.array(nonEmpty).min(2),
  limitations: z.array(text(10)).min(2),
  exampleProject: text(30),
  alternatives: z.array(text(10)).min(1),
  industryIds: z.array(idOf("industry")).min(1),
  ...meta,
});

// ---------------------------------------------------------------- tools & datasets
export const toolSchema = z.object({
  id: idOf("tool"),
  slug,
  name: nonEmpty,
  kind: z.enum(["python-package", "software", "language", "library", "platform", "standard", "database", "framework"]),
  domain: nonEmpty,
  description: text(40),
  purpose: text(20),
  languages: z.array(nonEmpty).min(1),
  disciplineIds: z.array(idOf("discipline")).default([]),
  methodIds: z.array(idOf("method")).default([]),
  industryIds: z.array(idOf("industry")).default([]),
  install: z.string().optional(),
  website: z.string().url().optional(),
  documentation: z.string().url().optional(),
  repository: z.string().url().optional(),
  license: nonEmpty,
  licenseType: z.enum(["open-source", "commercial", "freemium", "academic", "mixed", "proprietary-free"]),
  alternatives: z.array(idOf("tool")).default([]),
  maintenance: z.enum(["active", "maintenance", "archived", "unknown"]),
  verificationNotes: z.string().optional(),
  ...meta,
});
export const datasetSchema = z.object({
  id: idOf("dataset"),
  slug,
  name: nonEmpty,
  description: text(40),
  provider: nonEmpty,
  dataTypes: z.array(nonEmpty).min(1),
  url: z.string().url().optional(),
  license: z.string().optional(),
  access: z.enum(["open", "registration", "restricted", "commercial"]),
  disciplineIds: z.array(idOf("discipline")).default([]),
  industryIds: z.array(idOf("industry")).default([]),
  ...meta,
});

// ---------------------------------------------------------------- projects
export const projectSchema = z.object({
  id: idOf("project"),
  slug,
  title: nonEmpty,
  description: text(60),
  problemStatement: text(40),
  learningOutcomes: z.array(text(10)).min(2),
  difficulty,
  disciplineIds: z.array(idOf("discipline")).min(1),
  methodIds: z.array(idOf("method")).min(1),
  mathPrerequisiteIds: z.array(idOf("math")).min(1),
  toolIds: z.array(idOf("tool")).min(1),
  datasets: z.array(nonEmpty).min(1),
  steps: z.array(text(10)).min(4),
  expectedResults: text(30),
  metrics: z.array(nonEmpty).min(1),
  extensions: z.array(text(10)).min(2),
  industryRelevance: text(30),
  industryIds: z.array(idOf("industry")).default([]),
  effort: nonEmpty,
  ...meta,
});

// ---------------------------------------------------------------- learning paths
export const learningStepSchema = z.object({
  id: nonEmpty,
  title: nonEmpty,
  description: text(30),
  entityIds: z.array(z.string().regex(/^(math|discipline|method|tool)-[a-z0-9-]+$/)).default([]),
  estimatedHours: z.number().positive(),
});
export const learningPathSchema = z.object({
  id: idOf("path"),
  number: z.number().int(),
  slug,
  title: nonEmpty,
  icon: nonEmpty,
  audience: text(20),
  description: text(80),
  objectives: z.array(text(10)).min(3),
  prerequisites: z.array(nonEmpty).min(1),
  steps: z.array(learningStepSchema).min(6),
  toolIds: z.array(idOf("tool")).min(2),
  books: z.array(referenceSchema).min(1),
  courses: z.array(learningResourceSchema).min(1),
  resources: z.array(learningResourceSchema).default([]),
  exercises: z.array(text(10)).min(3),
  beginnerProjects: z.array(text(10)).min(1),
  intermediateProjects: z.array(text(10)).min(1),
  advancedProjects: z.array(text(10)).min(1),
  estimatedEffort: nonEmpty,
  difficulty,
  ...meta,
});

// ---------------------------------------------------------------- universal principles (Apply-Anywhere)
export const principleApplicationSchema = z.object({
  domain: nonEmpty,
  title: nonEmpty,
  disciplineId: idOf("discipline").optional(),
  modeled: text(15),
  systemRepresentation: text(15),
  changesOverTime: text(10),
  assumptions: text(15),
  sharedProperties: text(15),
  analogyBreaksDown: text(15),
});
export const principleSchema = z.object({
  id: idOf("principle"),
  slug,
  name: nonEmpty,
  icon: nonEmpty,
  summary: text(40),
  explanation: text(200),
  applications: z.array(principleApplicationSchema).min(4),
  mathematicalForms: z.array(equationSchema).default([]),
  caution: text(40),
  relatedPrincipleIds: z.array(idOf("principle")).min(2),
  methodIds: z.array(idOf("method")).default([]),
  ...meta,
});

export const relationshipTypes = [
  "IS_A", "PART_OF", "SUBFIELD_OF", "USES_METHOD", "USES_ALGORITHM", "USES_MODEL", "BASED_ON", "APPLIED_IN", "SOLVES",
  "ADDRESSES", "IMPLEMENTED_BY", "REQUIRES", "PRODUCES", "RELATED_TO", "EXTENDS", "SPECIALIZES", "DEPENDS_ON",
  "SIMILAR_TO", "PREREQUISITE_OF", "SUPPORTED_BY", "VALIDATED_BY", "HAS_APPLICATION", "HAS_LIMITATION", "SHARES_PRINCIPLE_WITH",
] as const;
export const relationshipSchema = z.object({
  id: nonEmpty,
  sourceId: nonEmpty,
  targetId: nonEmpty,
  relationshipType: z.enum(relationshipTypes),
  explanation: text(15),
  sourceReferenceIds: z.array(z.string()).default([]),
  verificationStatus: verificationStatus.default("pending_review"),
});

export type Group = z.infer<typeof groupSchema>;
export type Category = z.infer<typeof categorySchema>;
export type Discipline = z.infer<typeof disciplineSchema>;
export type Concept = z.infer<typeof conceptSchema>;
export type Method = z.infer<typeof methodSchema>;
export type MathFoundation = z.infer<typeof mathSchema>;
export type Engine = z.infer<typeof engineSchema>;
export type Industry = z.infer<typeof industrySchema>;
export type Application = z.infer<typeof applicationSchema>;
export type Problem = z.infer<typeof problemSchema>;
export type Tool = z.infer<typeof toolSchema>;
export type Dataset = z.infer<typeof datasetSchema>;
export type Project = z.infer<typeof projectSchema>;
export type LearningPath = z.infer<typeof learningPathSchema>;
export type Principle = z.infer<typeof principleSchema>;
export type Relationship = z.infer<typeof relationshipSchema>;
export type Equation = z.infer<typeof equationSchema>;
