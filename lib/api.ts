// Small helpers shared by route handlers. Never leaks stack traces or AWS ARNs.
import { NextResponse } from "next/server";

export function errorJson(code: string, message: string, status: number, headers?: Record<string, string>) {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

export const MAX_IMAGE_BYTES = 3.5 * 1024 * 1024;

/** Decodes a base64 JPEG (no data: prefix). Returns null if it isn't a JPEG. */
export function decodeJpeg(b64: string): { bytes: Buffer } | { error: "too_large" | "invalid" } {
  const clean = b64.replace(/^data:image\/jpeg;base64,/, "");
  // Cheap size check before allocating: base64 is ~4/3 of the byte size.
  if (clean.length > Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 8) return { error: "too_large" };
  const bytes = Buffer.from(clean, "base64");
  if (bytes.length > MAX_IMAGE_BYTES) return { error: "too_large" };
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return { error: "invalid" };
  return { bytes };
}
