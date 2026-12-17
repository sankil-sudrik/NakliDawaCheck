// Amazon Bedrock (Nova Lite) vision pass. DISPLAY ONLY plus the C9 input.
// It never fills batch/expiry fields and never changes any other check. Any failure => { available: false }.
import { ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { z } from "zod";
import { getBedrock } from "../aws";
import { getEnv } from "../env";
import type { LabelData, VisualResult } from "../engine/types";

const TIMEOUT_MS = 12_000;

const short = (n: number) => z.string().transform((s) => s.trim().slice(0, n));

const schema = z.object({
  photo_quality: z.enum(["good", "ok", "poor"]),
  observations: z
    .array(
      z.object({
        type: z.enum(["spelling", "print_quality", "tampering", "alignment", "missing_info", "physical_damage"]),
        confidence: z.enum(["high", "medium", "low"]),
        en: short(200),
        hi: short(300),
      }),
    )
    .default([]),
  summary_en: short(300).optional(),
  summary_hi: short(400).optional(),
});

const PROMPT = `You are helping a shopper in India look for visible packaging red flags on a
medicine strip or box. You are NOT deciding if it is genuine. Only report what
you can actually see in this photo.

Printed text we already extracted: {{labelSummary}}

Look for:
1. Spelling mistakes in the brand, generic name, or manufacturer name.
2. Blurry, smudged, doubled, or uneven printing of batch/expiry.
3. Batch or expiry that looks stamped over, scratched, or re-printed.
4. Misaligned text, mixed fonts within one line, or crooked labels.
5. Missing standard items (manufacturer address, Mfg. Lic. No., MRP).
6. Damaged foil, broken seal, or tablets of visibly different colour/size.

Rules:
- If the photo is too blurry to judge, say so with photo_quality "poor".
- Do not guess. Only list things you clearly see.
- Each observation must be short and plain, max 20 words.
- Give each observation in English and simple Hindi (Devanagari).

Return ONLY this JSON, no prose, no code fences:
{
  "photo_quality": "good" | "ok" | "poor",
  "observations": [
    { "type": "spelling" | "print_quality" | "tampering" | "alignment" |
              "missing_info" | "physical_damage",
      "confidence": "high" | "medium" | "low",
      "en": "...", "hi": "..." }
  ],
  "summary_en": "one sentence",
  "summary_hi": "one sentence"
}`;

export function labelSummary(label: LabelData): string {
  const parts = [
    label.productName && `product: ${label.productName}`,
    label.batch && `batch: ${label.batch}`,
    label.expiry && `expiry: ${label.expiry}`,
    label.manufacturer && `manufacturer: ${label.manufacturer}`,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "(nothing could be read)";
}

/** Strips anything before the first "{" and after the last "}", then validates with zod. */
export function parseVisualJson(text: string): VisualResult | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(text.slice(start, end + 1)));
    if (!parsed.success) return null;
    const d = parsed.data;
    return {
      available: true,
      photoQuality: d.photo_quality,
      observations: d.observations.slice(0, 5),
      summaryEn: d.summary_en,
      summaryHi: d.summary_hi,
    };
  } catch {
    return null;
  }
}

export async function analyzeVisual(imageBytes: Uint8Array, summary: string): Promise<VisualResult> {
  const unavailable: VisualResult = { available: false, observations: [] };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const out = await getBedrock().send(
      new ConverseCommand({
        modelId: getEnv().APP_BEDROCK_MODEL_ID,
        messages: [
          {
            role: "user",
            content: [
              { image: { format: "jpeg", source: { bytes: imageBytes } } },
              { text: PROMPT.replace("{{labelSummary}}", summary) },
            ],
          },
        ],
        inferenceConfig: { maxTokens: 700, temperature: 0.1 },
      }),
      { abortSignal: controller.signal },
    );
    const text = (out.output?.message?.content ?? [])
      .map((c) => ("text" in c && c.text ? c.text : ""))
      .join("");
    return parseVisualJson(text) ?? unavailable;
  } catch {
    return unavailable;
  } finally {
    clearTimeout(timer);
  }
}
