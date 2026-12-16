/**
 * Query expansion dictionary used by global search and the problem-first matcher.
 * Keys are normalized single words; values are additional terms to search for.
 */
export const SYNONYMS: Record<string, string[]> = {
  truck: ["vehicle", "delivery", "routing", "fleet"], trucks: ["vehicle", "delivery", "routing", "fleet"],
  delivery: ["routing", "logistics", "route"], deliveries: ["routing", "logistics", "route", "delivery"],
  route: ["routing", "path"], routes: ["routing", "path"],
  spread: ["propagation", "diffusion", "contagion", "cascade"], spreads: ["propagation", "diffusion", "contagion"],
  rumor: ["information", "propagation", "diffusion"], viral: ["contagion", "propagation", "diffusion"],
  stock: ["financial", "market", "asset", "equity"], stocks: ["financial", "market", "asset"],
  volatility: ["variance", "garch", "risk"], price: ["pricing", "valuation"],
  airflow: ["fluid", "aerodynamics", "cfd", "flow", "ventilation"], wind: ["airflow", "aerodynamics", "fluid"],
  equation: ["symbolic", "regression", "model"], equations: ["symbolic", "regression", "model", "discovery"],
  forecast: ["prediction", "forecasting", "time-series"], forecasting: ["prediction", "time-series"], predict: ["forecast", "prediction", "forecasting"],
  demand: ["sales", "load", "consumption", "forecasting"],
  fraud: ["anomaly", "detection", "transactions"], unusual: ["anomaly", "outlier"], anomalies: ["anomaly", "outlier"],
  failure: ["reliability", "maintenance", "fault"], failures: ["reliability", "maintenance", "fault", "cascading"],
  machine: ["equipment"], equipment: ["machine", "asset", "maintenance"],
  traffic: ["transportation", "congestion", "mobility"], congestion: ["traffic", "queueing"],
  climate: ["weather", "earth", "atmosphere", "warming"], weather: ["meteorology", "forecast", "atmosphere"],
  hospital: ["healthcare", "clinical", "patient"], patients: ["healthcare", "clinical"],
  influential: ["centrality", "influence", "pagerank"], influence: ["centrality", "pagerank"],
  bank: ["financial", "banking", "systemic"], banks: ["financial", "banking", "systemic"], interconnected: ["network", "systemic", "interdependence"],
  institutions: ["banks", "network", "systemic"],
  energy: ["power", "electricity", "consumption"], electricity: ["power", "grid", "energy"],
  schedule: ["scheduling", "optimization"], schedules: ["scheduling", "optimization"],
  optimize: ["optimization", "optimal"], optimise: ["optimization", "optimal"], minimize: ["optimization"], maximize: ["optimization"],
  simulate: ["simulation", "model"], simulation: ["simulate", "model"], model: ["modeling", "simulation"],
  uncertainty: ["probabilistic", "bayesian", "risk"], uncertain: ["uncertainty", "probabilistic"],
  population: ["demography", "dynamics", "ecology"], collective: ["swarm", "flocking", "emergence"],
  ai: ["artificial", "intelligence", "machine", "learning"], ml: ["machine", "learning"],
  python: ["package", "library"], packages: ["package", "library", "software"], library: ["package", "software"],
  drug: ["pharmaceutical", "molecule", "compound"], drugs: ["pharmaceutical", "molecule"],
  gene: ["genomics", "genetic", "dna"], genes: ["genomics", "genetic"], dna: ["genomics", "sequence"],
  brain: ["neuroscience", "neural"], city: ["urban", "cities"], cities: ["urban", "city"],
  supply: ["logistics", "supply-chain"], chain: ["supply-chain"], chains: ["supply-chain"],
  complex: ["complexity", "emergent"], adaptive: ["adaptation", "evolution"],
  cascading: ["cascade", "failure", "contagion"], hypothesis: ["inference", "bayesian", "model comparison"], hypotheses: ["inference", "bayesian", "model comparison"],
};
export const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "can", "do", "does", "for", "from", "how", "i", "in", "into", "is", "it", "me", "my", "of", "on", "or",
  "our", "should", "the", "their", "to", "use", "using", "we", "what", "when", "where", "which", "who", "why", "with", "you", "your", "find", "want", "need", "help", "about", "best", "way",
]);
export function tokenize(q: string): string[] {
  return q.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9+#.-]+/).map((t) => t.replace(/^[.-]+|[.-]+$/g, "")).filter((t) => t && !STOPWORDS.has(t));
}
export function expandQuery(q: string): { terms: string[]; expansions: string[] } {
  const terms = tokenize(q);
  const expansions = new Set<string>();
  for (const t of terms) for (const s of SYNONYMS[t] ?? []) if (!terms.includes(s)) expansions.add(s);
  return { terms, expansions: [...expansions] };
}
