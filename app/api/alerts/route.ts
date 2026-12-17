import { NextResponse } from "next/server";
import { errorJson } from "@/lib/api";
import { listFlagged } from "@/lib/db/flagged";
import { textNorm, batchNorm } from "@/lib/engine/normalize";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const limitRaw = parseInt(url.searchParams.get("limit") ?? "200", 10);
  const limit = Math.min(Math.max(Number.isFinite(limitRaw) ? limitRaw : 200, 1), 2000);

  try {
    const all = await listFlagged();
    let latestMonth: string | null = null;
    for (const i of all) if (i.sourceMonth && (!latestMonth || i.sourceMonth > latestMonth)) latestMonth = i.sourceMonth;

    let items = all;
    if (q) {
      const nq = textNorm(q);
      const bq = batchNorm(q);
      items = all.filter(
        (i) =>
          (nq && (textNorm(i.drugName).includes(nq) || textNorm(i.manufacturer).includes(nq))) ||
          (bq.length >= 2 && i.batchNorm.includes(bq)),
      );
    }
    return NextResponse.json(
      { items: items.slice(0, limit), total: all.length, matched: items.length, latestMonth },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60" } },
    );
  } catch {
    return errorJson("ALERTS_UNAVAILABLE", "Couldn't load the flagged batch list.", 502);
  }
}
