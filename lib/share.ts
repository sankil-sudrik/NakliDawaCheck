import { batchNorm } from "./engine/normalize";
import type { Params } from "./i18n";
import type { StoredResult } from "./session";

type T = (key: string, params?: Params) => string;

export function productOf(r: StoredResult): string {
  const x = r.response.extracted;
  return x.label.productName ?? x.qr?.productName ?? "—";
}

export function batchOf(r: StoredResult): string {
  const x = r.response.extracted;
  return x.label.batch ?? x.qr?.batch ?? "—";
}

export function expiryOf(r: StoredResult): string {
  const x = r.response.extracted;
  return x.label.expiry ?? x.qr?.expiry ?? "—";
}

export function buildShareText(t: T, r: StoredResult, dateLabel: string): string {
  return t("result.shareText", {
    verdict: t(`verdict.${r.response.verdict}.title`),
    reason: t(r.response.reasonKey, r.response.params),
    product: productOf(r),
    batch: batchOf(r),
    exp: expiryOf(r),
    date: dateLabel,
  });
}

export function buildComplaint(t: T, r: StoredResult, dateLabel: string): string {
  const x = r.response.extracted;
  return t("report.complaint", {
    product: productOf(r),
    batch: batchOf(r),
    exp: expiryOf(r),
    manufacturer: x.label.manufacturer ?? x.qr?.manufacturer ?? "—",
    date: dateLabel,
    reason: t(r.response.reasonKey, r.response.params),
  });
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Native share sheet if available, otherwise WhatsApp. Returns false if the person cancelled. */
export async function shareText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ text });
      return true;
    } catch {
      return false;
    }
  }
  window.open(whatsappUrl(text), "_blank", "noopener,noreferrer");
  return true;
}

export const sameBatch = (a?: string, b?: string) => !!a && !!b && batchNorm(a) === batchNorm(b);
