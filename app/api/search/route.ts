import { NextResponse } from "next/server";
import { searchPages } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") ?? "";
  const results = await searchPages(query);

  return NextResponse.json({ results });
}
