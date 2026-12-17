// Pure CSV -> DynamoDB item conversion for the monthly flagged-batch list. Used by scripts/ingest-alerts.ts.
import { z } from "zod";
import { batchNorm, monthYear, textNorm } from "./engine/normalize";
import type { FlagReason, FlaggedItem } from "./engine/types";

export const CSV_COLUMNS = [
  "source_month", "drug_name", "batch_no", "manufacturer", "reason",
  "reported_by", "state", "mfg_date", "exp_date", "source_url", "is_demo",
] as const;

const REQUIRED = ["source_month", "drug_name", "batch_no", "manufacturer", "reason", "reported_by"];

/** Small RFC-4180-style parser: quoted fields, escaped quotes, CRLF, BOM. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const endRow = () => {
    row.push(field);
    field = "";
    if (row.some((f) => f.trim() !== "")) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else field += c;
  }
  endRow();
  return rows;
}

const rowSchema = z.object({
  source_month: z.string().trim().min(1),
  drug_name: z.string().trim().min(1),
  batch_no: z.string().trim().min(1),
  manufacturer: z.string().trim().min(1),
  reason: z.string().trim().min(1),
  reported_by: z.string().trim().min(1),
  state: z.string().trim().default(""),
  mfg_date: z.string().trim().default(""),
  exp_date: z.string().trim().default(""),
  source_url: z.string().trim().default(""),
  is_demo: z.string().trim().default("false"),
});

function mapReason(v: string): FlagReason | null {
  const u = v.trim().toUpperCase().replace(/[\s_-]+/g, " ");
  if (u === "NSQ" || u === "NOT OF STANDARD QUALITY") return "NSQ";
  if (u === "SPURIOUS") return "SPURIOUS";
  if (u === "MISBRANDED") return "MISBRANDED";
  if (u === "ADULTERATED") return "ADULTERATED";
  return null;
}

export interface IngestResult {
  items: FlaggedItem[];
  errors: string[];
  duplicates: number;
}

export function rowsToItems(rows: string[][]): IngestResult {
  const result: IngestResult = { items: [], errors: [], duplicates: 0 };
  if (rows.length === 0) {
    result.errors.push("The CSV is empty.");
    return result;
  }
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const missing = REQUIRED.filter((c) => !header.includes(c));
  if (missing.length) {
    result.errors.push(`Missing required column(s): ${missing.join(", ")}`);
    return result;
  }

  const seen = new Set<string>();
  rows.slice(1).forEach((cells, idx) => {
    const line = idx + 2;
    const record: Record<string, string> = {};
    header.forEach((h, i) => {
      if (cells[i] !== undefined) record[h] = cells[i];
    });
    const parsed = rowSchema.safeParse(record);
    if (!parsed.success) {
      result.errors.push(`Line ${line}: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
      return;
    }
    const r = parsed.data;
    const sourceMonth = monthYear(r.source_month);
    const reason = mapReason(r.reason);
    const reportedBy = r.reported_by.trim().toUpperCase();
    const bn = batchNorm(r.batch_no);
    const mfg = r.mfg_date ? monthYear(r.mfg_date) : "";
    const exp = r.exp_date ? monthYear(r.exp_date) : "";
    const problems: string[] = [];
    if (!sourceMonth) problems.push(`bad source_month "${r.source_month}"`);
    if (!reason) problems.push(`bad reason "${r.reason}"`);
    if (reportedBy !== "CDSCO" && reportedBy !== "STATE") problems.push(`bad reported_by "${r.reported_by}"`);
    if (!bn) problems.push("empty batch_no");
    if (mfg === null) problems.push(`bad mfg_date "${r.mfg_date}"`);
    if (exp === null) problems.push(`bad exp_date "${r.exp_date}"`);
    if (r.source_url && !/^https?:\/\//i.test(r.source_url)) problems.push("source_url must start with http(s)://");
    if (problems.length || !sourceMonth || !reason) {
      result.errors.push(`Line ${line}: ${problems.join("; ")}`);
      return;
    }

    const drugNorm = textNorm(r.drug_name) || r.drug_name.toLowerCase();
    const dedupe = `${sourceMonth}#${bn}#${drugNorm}`;
    if (seen.has(dedupe)) {
      result.duplicates++;
      return;
    }
    seen.add(dedupe);

    result.items.push({
      drugName: r.drug_name,
      batchNo: r.batch_no,
      batchNorm: bn,
      manufacturer: r.manufacturer,
      manufacturerNorm: textNorm(r.manufacturer),
      reason,
      reportedBy: reportedBy as "CDSCO" | "STATE",
      state: r.state || undefined,
      mfgDate: mfg ?? "",
      expDate: exp ?? "",
      sourceMonth,
      sourceUrl: r.source_url || undefined,
      isDemo: /^(true|1|yes|y)$/i.test(r.is_demo),
    });
  });
  return result;
}

/** The two DynamoDB items for one flagged batch (4.1 lookup item + 4.2 listing item). */
export function toDynamoItems(f: FlaggedItem): Record<string, unknown>[] {
  const drugNorm = textNorm(f.drugName) || f.drugName.toLowerCase();
  const attrs = {
    drugName: f.drugName,
    batchNo: f.batchNo,
    batchNorm: f.batchNorm,
    manufacturer: f.manufacturer,
    manufacturerNorm: f.manufacturerNorm ?? textNorm(f.manufacturer),
    reason: f.reason,
    reportedBy: f.reportedBy,
    state: f.state,
    mfgDate: f.mfgDate ?? "",
    expDate: f.expDate ?? "",
    sourceMonth: f.sourceMonth,
    sourceUrl: f.sourceUrl,
    isDemo: f.isDemo,
  };
  return [
    { PK: `BATCH#${f.batchNorm}`, SK: `SRC#${f.sourceMonth}#${drugNorm}`, ...attrs },
    { PK: "ALERTLIST", SK: `${f.sourceMonth}#${f.batchNorm}#${drugNorm}`, ...attrs },
  ];
}
