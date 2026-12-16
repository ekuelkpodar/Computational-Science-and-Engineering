import { NextResponse } from "next/server";
import { getRepository } from "@/lib/repository";

export const dynamic = "force-dynamic";
/** Redirect to a random discipline (powers the "Random discipline" discovery button). */
export async function GET(req: Request) {
  const disciplines = await getRepository().all("disciplines");
  const d = disciplines[Math.floor(Math.random() * disciplines.length)];
  return NextResponse.redirect(new URL(d ? `/disciplines/${d.slug}` : "/disciplines", req.url), 307);
}
