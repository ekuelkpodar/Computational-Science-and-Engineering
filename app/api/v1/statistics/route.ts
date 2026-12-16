import { getRepository } from "@/lib/repository";
import { ok } from "@/lib/api/http";
export async function GET() { return ok(await getRepository().statistics()); }
