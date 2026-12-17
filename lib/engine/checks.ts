// The nine deterministic checks. Pure code. The AI (check C9) can only raise caution to "warn".
import { batchNorm, foldConfusables, monthIndex, monthYear, tokenOverlap } from "./normalize";
import type {
  Check,
  CheckStatus,
  FlaggedItem,
  FlaggedLookup,
  LabelData,
  Params,
  QrData,
  VisualResult,
} from "./types";

export const SHORTENERS = ["bit.ly", "tinyurl.com", "t.co", "goo.gl", "cutt.ly", "is.gd", "rb.gy"];

export interface RunChecksInput {
  qr: QrData | null;
  label: LabelData;
  /** null = the flagged list could not be reached (DynamoDB error). */
  lookup: FlaggedLookup | null;
  visual: VisualResult;
  now?: Date;
}

/** The batch we look up in the flagged list: the printed one first, else the QR one. */
export function pickLookupBatch(label: LabelData, qr: QrData | null): string | undefined {
  return label.batch ?? qr?.batch ?? undefined;
}

function make(
  id: Check["id"],
  status: CheckStatus,
  variant: string,
  params: Params = {},
  evidence?: Check["evidence"],
): Check {
  return {
    id,
    status,
    titleKey: `check.${id}.title`,
    detailKey: `check.${id}.${variant}`,
    params,
    ...(evidence ? { evidence } : {}),
  };
}

function hostIsShortener(host: string): boolean {
  return SHORTENERS.some((s) => host === s || host.endsWith(`.${s}`));
}

function matchFlagged(item: FlaggedItem, label: LabelData, qr: QrData | null): boolean {
  const names = [label.productName, qr?.productName];
  const makers = [label.manufacturer, qr?.manufacturer];
  const drug = Math.max(...names.map((n) => tokenOverlap(n, item.drugName)));
  const maker = Math.max(...makers.map((n) => tokenOverlap(n, item.manufacturer)));
  return drug >= 0.4 || maker >= 0.4;
}

export function runChecks(input: RunChecksInput): Check[] {
  const { qr, label, lookup, visual } = input;
  const now = input.now ?? new Date();
  const nowYm = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const checks: Check[] = [];

  // C1: QR / 2D code found?
  checks.push(qr ? make("qr_found", "pass", "pass", { format: qr.format }) : make("qr_found", "skip", "skip"));

  // C2: batch, QR vs strip
  if (qr?.batch && label.batch) {
    const a = batchNorm(qr.batch);
    const b = batchNorm(label.batch);
    const evidence = { label: "batch", left: qr.batch, right: label.batch };
    if (a === b) checks.push(make("batch_match", "pass", "pass", { batch: label.batch }, evidence));
    else if (foldConfusables(a) === foldConfusables(b))
      checks.push(make("batch_match", "warn", "near", { qr: qr.batch, strip: label.batch }, evidence));
    else checks.push(make("batch_match", "fail", "fail", { qr: qr.batch, strip: label.batch }, evidence));
  } else {
    checks.push(make("batch_match", "skip", "skip"));
  }

  // C3: expiry, QR vs strip
  const qrExp = monthYear(qr?.expiry);
  const lblExp = monthYear(label.expiry);
  if (qrExp && lblExp) {
    const evidence = { label: "expiry", left: qrExp, right: lblExp };
    checks.push(
      qrExp === lblExp
        ? make("expiry_match", "pass", "pass", { expiryMonth: lblExp }, evidence)
        : make("expiry_match", "fail", "fail", { qrMonth: qrExp, stripMonth: lblExp }, evidence),
    );
  } else {
    checks.push(make("expiry_match", "skip", "skip"));
  }

  // C4: manufacturing date, QR vs strip (OCR is less reliable here, so only a warning)
  const qrMfg = monthYear(qr?.mfgDate);
  const lblMfg = monthYear(label.mfgDate);
  if (qrMfg && lblMfg) {
    const evidence = { label: "mfg", left: qrMfg, right: lblMfg };
    checks.push(
      qrMfg === lblMfg
        ? make("mfg_match", "pass", "pass", { mfgMonth: lblMfg }, evidence)
        : make("mfg_match", "warn", "warn", { qrMonth: qrMfg, stripMonth: lblMfg }, evidence),
    );
  } else {
    checks.push(make("mfg_match", "skip", "skip"));
  }

  // C5: expired / expiring soon / unreadable
  const exp = lblExp ?? qrExp;
  if (!exp) {
    checks.push(make("expired", "warn", "unknown"));
  } else {
    const diff = monthIndex(exp) - monthIndex(nowYm);
    if (diff < 0) checks.push(make("expired", "fail", "expired", { expiryMonth: exp }));
    else if (diff <= 2) checks.push(make("expired", "warn", "soon", { expiryMonth: exp }));
    else checks.push(make("expired", "pass", "pass", { expiryMonth: exp }));
  }

  // C6: flagged batch list
  const batch = pickLookupBatch(label, qr);
  if (!batch) {
    checks.push(make("flagged_batch", "skip", "nobatch"));
  } else if (!lookup) {
    checks.push(make("flagged_batch", "warn", "unavailable", { batch }));
  } else {
    const hit = lookup.matches.find((m) => matchFlagged(m, label, qr));
    if (hit) {
      checks.push(
        make("flagged_batch", "fail", "fail", {
          batch,
          drugName: hit.drugName,
          manufacturer: hit.manufacturer,
          reason: hit.reason,
          sourceMonth: hit.sourceMonth,
          reportedBy: hit.reportedBy,
        }),
      );
    } else if (lookup.matches.length > 0) {
      checks.push(make("flagged_batch", "warn", "partial", { batch }));
    } else {
      checks.push(
        make("flagged_batch", "pass", "pass", {
          batch,
          count: lookup.count,
          latestMonth: lookup.latestMonth ?? "",
        }),
      );
    }
  }

  // C7: mandatory label details present
  const found = [label.batch, label.expiry, label.mfgDate, label.manufacturer, label.licenceNo, label.mrp].filter(
    Boolean,
  ).length;
  if (found >= 5) checks.push(make("label_complete", "pass", "pass", { found, total: 6 }));
  else if (found >= 3) checks.push(make("label_complete", "warn", "warn", { found, total: 6 }));
  else checks.push(make("label_complete", "skip", "skip", { found, total: 6 }));

  // C8: QR link
  if (qr?.kind === "url" && qr.urlHost) {
    if (hostIsShortener(qr.urlHost)) checks.push(make("qr_url", "warn", "shortener", { host: qr.urlHost }));
    else if (qr.urlSecure === false) checks.push(make("qr_url", "warn", "insecure", { host: qr.urlHost }));
    else checks.push(make("qr_url", "pass", "pass", { host: qr.urlHost }));
  } else if (qr?.kind === "url") {
    checks.push(make("qr_url", "warn", "insecure", { host: qr.url ?? "?" }));
  } else {
    checks.push(make("qr_url", "skip", "skip"));
  }

  // C9: AI visual observations. This check can only ever be pass / warn / skip, never fail.
  if (!visual.available) {
    checks.push(make("visual", "skip", "skip"));
  } else {
    const high = visual.observations.filter((o) => o.confidence === "high").length;
    checks.push(high >= 1 ? make("visual", "warn", "warn", { count: high }) : make("visual", "pass", "pass"));
  }

  return checks;
}
