import { DetectDocumentTextCommand } from "@aws-sdk/client-textract";
import { z } from "zod";
import { analyzeVisual, labelSummary } from "@/lib/ai/visual";
import { decodeJpeg, errorJson } from "@/lib/api";
import { getTextract } from "@/lib/aws";
import { incrementStats } from "@/lib/db/stats";
import { lookupFlagged } from "@/lib/db/flagged";
import { pickLookupBatch, runChecks } from "@/lib/engine/checks";
import { parseLabel } from "@/lib/engine/label";
import { parseCode } from "@/lib/engine/qr";
import type { CheckResponse, FlaggedLookup, VisualResult } from "@/lib/engine/types";
import { decideVerdict } from "@/lib/engine/verdict";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const bodySchema = z.object({
  image: z.string().min(100),
  code: z.object({ raw: z.string().max(4000), format: z.string().max(40) }).nullable(),
  lang: z.enum(["en", "hi"]),
});

interface Line {
  text: string;
  top: number;
  left: number;
}

export async function POST(req: Request) {
  const t0 = Date.now();
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return errorJson("BAD_REQUEST", "Invalid request.", 400);
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return errorJson("BAD_REQUEST", "Invalid request.", 400);
  const { image, code } = parsed.data;

  const decoded = decodeJpeg(image);
  if ("error" in decoded) {
    if (decoded.error === "too_large") return errorJson("TOO_LARGE", "Photo too large, please retake", 413);
    return errorJson("BAD_IMAGE", "That doesn't look like a photo. Please retake.", 400);
  }
  const bytes = decoded.bytes;

  // 1. Textract: read the printed label.
  let lines: string[];
  const tOcr = Date.now();
  try {
    const out = await getTextract().send(new DetectDocumentTextCommand({ Document: { Bytes: bytes } }));
    const found: Line[] = [];
    for (const b of out.Blocks ?? []) {
      if (b.BlockType === "LINE" && b.Text) {
        found.push({
          text: b.Text,
          top: b.Geometry?.BoundingBox?.Top ?? 0,
          left: b.Geometry?.BoundingBox?.Left ?? 0,
        });
      }
    }
    // Top-to-bottom, left-to-right (lines within ~1.2% of page height count as the same row).
    found.sort((a, b) => (Math.abs(a.top - b.top) > 0.012 ? a.top - b.top : a.left - b.left));
    lines = found.map((l) => l.text);
  } catch {
    return errorJson("OCR_FAILED", "We couldn't read the label.", 502);
  }
  const ocrMs = Date.now() - tOcr;

  // 2. Parse (pure code).
  const label = parseLabel(lines);
  const qr = code ? parseCode(code.raw, code.format) : null;
  const batch = pickLookupBatch(label, qr);

  // 3. In parallel: flagged-batch lookup (DynamoDB) and visual observations (Bedrock).
  const tPar = Date.now();
  const lookupP: Promise<FlaggedLookup | null> = lookupFlagged(batch).catch(() => null);
  const visualP: Promise<VisualResult> = analyzeVisual(bytes, labelSummary(label)).catch(
    (): VisualResult => ({ available: false, observations: [] }),
  );
  const [lookup, visual] = await Promise.all([lookupP, visualP]);
  const parMs = Date.now() - tPar;

  // 4. Checks and verdict: plain code decides.
  const checks = runChecks({ qr, label, lookup, visual });
  const result = decideVerdict(checks);

  // 5. Anonymous counters, fire-and-forget.
  incrementStats(result.verdict).catch(() => undefined);

  const response: CheckResponse = {
    verdict: result.verdict,
    reasonKey: result.reasonKey,
    params: result.params,
    checks,
    extracted: { label, qr },
    visual,
    flaggedListMeta: { count: lookup?.count ?? 0, latestMonth: lookup?.latestMonth ?? null },
    timingsMs: { ocr: ocrMs, lookupAndVisual: parMs, total: Date.now() - t0 },
  };
  return NextResponse.json(response, { headers: { "Cache-Control": "no-store" } });
}
