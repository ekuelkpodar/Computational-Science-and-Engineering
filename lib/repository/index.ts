import { createStaticRepository } from "./static";
import { createPostgresRepository } from "./postgres";
import type { AtlasRepository } from "./types";

let repo: AtlasRepository | null = null;
/** Returns the repository for the configured DATA_MODE ("static" by default, or "postgres"). */
export function getRepository(): AtlasRepository {
  if (repo) return repo;
  repo = process.env.DATA_MODE === "postgres" ? createPostgresRepository() : createStaticRepository();
  return repo;
}
export type { AtlasRepository, EntityRef } from "./types";
