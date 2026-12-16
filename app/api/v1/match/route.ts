import type { NextRequest } from "next/server";
import { getRepository } from "@/lib/repository";
import { aggregateRecommendations, explainMatch, matchProblems } from "@/lib/recommendations/problem-matcher";
import { fail, ok } from "@/lib/api/http";

/** Deterministic problem matcher: `?q=How do I optimize truck deliveries?` → matched problems, explanations, recommended disciplines/methods. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) return fail(400, "Query parameter q is required.");
  const problems = await getRepository().all("problems");
  const matches = matchProblems(q, problems as never, 10);
  return ok({ query: q, matches: matches.map((m) => ({ id: m.problem.id, title: m.problem.title, score: m.score, explanation: explainMatch(m), reasons: m.reasons })), recommendations: aggregateRecommendations(matches) });
}
