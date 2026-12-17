import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, decodeJpeg, errorJson } from "@/lib/api";
import { saveReport } from "@/lib/db/reports";

export const runtime = "nodejs";
export const maxDuration = 30;

const bodySchema = z.object({
  image: z.string().min(100),
  checks: z.array(z.unknown()).max(20),
  extracted: z.record(z.unknown()),
  verdict: z.enum(["green", "amber", "red"]),
  note: z.string().max(300).optional(),
});

// Simple in-memory rate limit: max 5 reports per IP per hour.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return false;
}

export async function POST(req: Request) {
  if (limited(clientIp(req))) {
    return errorJson("RATE_LIMITED", "Too many reports. Please try again later.", 429);
  }
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return errorJson("BAD_REQUEST", "Invalid request.", 400);
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return errorJson("BAD_REQUEST", "Invalid request.", 400);

  const decoded = decodeJpeg(parsed.data.image);
  if ("error" in decoded) {
    return decoded.error === "too_large"
      ? errorJson("TOO_LARGE", "Photo too large, please retake", 413)
      : errorJson("BAD_IMAGE", "That doesn't look like a photo.", 400);
  }

  try {
    const { id } = await saveReport({
      image: decoded.bytes,
      verdict: parsed.data.verdict,
      extracted: parsed.data.extracted,
      checks: parsed.data.checks,
      note: parsed.data.note,
    });
    return NextResponse.json({ id });
  } catch {
    return errorJson("REPORT_FAILED", "Couldn't save the report. Please try again.", 502);
  }
}
