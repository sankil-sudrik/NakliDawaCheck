// Shared types for the pure-code engine. No AWS imports here.

export type Verdict = "green" | "amber" | "red";
export type CheckStatus = "pass" | "warn" | "fail" | "skip";

export type CheckId =
  | "qr_found"
  | "batch_match"
  | "expiry_match"
  | "mfg_match"
  | "expired"
  | "flagged_batch"
  | "label_complete"
  | "qr_url"
  | "visual";

export type ParamValue = string | number;
export type Params = Record<string, ParamValue>;

export interface QrData {
  raw: string;
  format: string;
  kind: "gs1" | "url" | "keyvalue" | "plain" | "barcode";
  gtin?: string;
  batch?: string;
  expiry?: string;
  mfgDate?: string;
  productName?: string;
  manufacturer?: string;
  licenceNo?: string;
  url?: string;
  urlHost?: string;
  /** false only when the QR explicitly uses http:// */
  urlSecure?: boolean;
}

export interface LabelData {
  batch?: string;
  expiry?: string;
  mfgDate?: string;
  mrp?: string;
  manufacturer?: string;
  licenceNo?: string;
  productName?: string;
  rawLines: string[];
}

export type FlagReason = "NSQ" | "SPURIOUS" | "MISBRANDED" | "ADULTERATED";

export interface FlaggedItem {
  drugName: string;
  batchNo: string;
  batchNorm: string;
  manufacturer: string;
  manufacturerNorm?: string;
  reason: FlagReason;
  reportedBy: "CDSCO" | "STATE";
  state?: string;
  mfgDate?: string;
  expDate?: string;
  sourceMonth: string;
  sourceUrl?: string;
  isDemo: boolean;
}

export interface FlaggedLookup {
  /** Items whose batchNorm equals the batch we looked up. */
  matches: FlaggedItem[];
  /** Total flagged batches we hold. */
  count: number;
  /** Latest sourceMonth (YYYY-MM) or null. */
  latestMonth: string | null;
}

export type ObservationType =
  | "spelling"
  | "print_quality"
  | "tampering"
  | "alignment"
  | "missing_info"
  | "physical_damage";
export type Confidence = "high" | "medium" | "low";

export interface VisualObservation {
  type: ObservationType;
  confidence: Confidence;
  en: string;
  hi: string;
}

export interface VisualResult {
  available: boolean;
  photoQuality?: "good" | "ok" | "poor";
  observations: VisualObservation[];
  summaryEn?: string;
  summaryHi?: string;
}

export interface CheckEvidence {
  label: string;
  left: string;
  right: string;
}

export interface Check {
  id: CheckId;
  status: CheckStatus;
  titleKey: string;
  detailKey: string;
  params: Params;
  evidence?: CheckEvidence;
}

export interface VerdictResult {
  verdict: Verdict;
  reasonKey: string;
  params: Params;
}

export interface ExtractedData {
  label: LabelData;
  qr: QrData | null;
}

export interface CheckResponse {
  verdict: Verdict;
  reasonKey: string;
  params: Params;
  checks: Check[];
  extracted: ExtractedData;
  visual: VisualResult;
  flaggedListMeta: { count: number; latestMonth: string | null };
  timingsMs: Record<string, number>;
}
