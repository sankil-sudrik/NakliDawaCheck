// Result storage: full result in sessionStorage (plus the history copy in localStorage).
import type { CheckResponse } from "./engine/types";
import { addHistory, getHistory } from "./history";
import type { Lang } from "./i18n";

export interface StoredResult {
  id: string;
  createdAt: string;
  lang: Lang;
  sample: boolean;
  sampleId?: string;
  response: CheckResponse;
  /** Small JPEG data URL for history. */
  thumb?: string;
  /** ~1000px JPEG data URL used only if the person reports the strip. */
  reportImage?: string;
}

const key = (id: string) => `ndc.result.${id}`;

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID().slice(0, 12);
  return Math.random().toString(36).slice(2, 14);
}

export function saveResult(r: StoredResult): void {
  try {
    sessionStorage.setItem(key(r.id), JSON.stringify(r));
  } catch {
    /* quota: drop the report image and try again */
    try {
      sessionStorage.setItem(key(r.id), JSON.stringify({ ...r, reportImage: undefined }));
    } catch {
      /* ignore */
    }
  }
  addHistory({
    id: r.id,
    date: r.createdAt,
    verdict: r.response.verdict,
    product: r.response.extracted.label.productName ?? r.response.extracted.qr?.productName,
    batch: r.response.extracted.label.batch ?? r.response.extracted.qr?.batch,
    expiry: r.response.extracted.label.expiry ?? r.response.extracted.qr?.expiry,
    thumb: r.thumb,
    sample: r.sample,
    lang: r.lang,
    response: r.response,
  });
}

export function loadResult(id: string): StoredResult | null {
  try {
    const raw = sessionStorage.getItem(key(id));
    if (raw) return JSON.parse(raw) as StoredResult;
  } catch {
    /* ignore */
  }
  const h = getHistory().find((e) => e.id === id);
  if (h) {
    return {
      id: h.id,
      createdAt: h.date,
      lang: h.lang,
      sample: Boolean(h.sample),
      response: h.response,
      thumb: h.thumb,
    };
  }
  return null;
}
