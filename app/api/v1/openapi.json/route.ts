import { NextResponse } from "next/server";
import { openApiDocument } from "@/lib/api/openapi";
import { CORS } from "@/lib/api/http";
export const dynamic = "force-static";
export function GET() { return NextResponse.json(openApiDocument(), { headers: CORS }); }
