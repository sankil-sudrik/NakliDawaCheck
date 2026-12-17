import { NextResponse } from "next/server";
import { errorJson } from "@/lib/api";
import { getStats } from "@/lib/db/stats";

export const runtime = "nodejs";

export async function GET() {
  try {
    const stats = await getStats();
    return NextResponse.json(stats, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" } });
  } catch {
    return errorJson("STATS_UNAVAILABLE", "Stats are unavailable right now.", 502);
  }
}
