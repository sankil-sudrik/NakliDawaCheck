// Parses OCR lines from a medicine strip into structured label data. Tolerant of OCR noise.
import { monthYear } from "./normalize";
import type { LabelData } from "./types";

const DATE = String.raw`([A-Z]{3,9}[\s.\-/]*\d{2,4}|\d{1,2}[\s.\-/]\d{2,4})`;

const BATCH_RE = new RegExp(
  String.raw`\b(?:B\.?\s*No\.?|Batch\s*(?:No\.?|Number)?|BN|Lot\s*(?:No\.?)?)\s*[:.\-]?\s*(?=[A-Z0-9\-/]*\d)([A-Z0-9][A-Z0-9\-/]{2,19})`,
  "gi",
);
const EXPIRY_RE = new RegExp(
  String.raw`\b(?:Exp(?:iry)?\.?\s*(?:Date|Dt\.?)?|Use\s*before)\s*[:.\-]?\s*` + DATE,
  "gi",
);
const MFG_RE = new RegExp(
  String.raw`\b(?:Mfg\.?|Mfd\.?|Manufactured)(?!\s*(?:by|Lic))\s*(?:Date|Dt\.?)?\s*[:.\-]?\s*` + DATE,
  "gi",
);
const MRP_RE = /\bM\.?R\.?P\.?[^0-9₹]*(?:₹|Rs\.?)?\s*([0-9]+(?:\.[0-9]{1,2})?)/gi;
const LICENCE_RE = new RegExp(
  String.raw`\b(?:Mfg\.?\s*Lic(?:ence|ense)?\.?\s*(?:No\.?)?|Lic(?:ence|ense)?\.?\s*No\.?|M\.L\.?\s*(?:No\.?)?)\s*[:.\-]?\s*(?=[A-Z0-9\-/]*\d)([A-Z0-9][A-Z0-9\-/]{2,24})`,
  "gi",
);
const MFR_RE = /(?:Manufactured|Mfd\.?|Mfg\.?)\s*by\s*[:.\-]?\s*(.*)$/i;
const MKT_RE = /Marketed\s*by\s*[:.\-]?\s*(.*)$/i;
const FORM_RE = /\b(Tablets?|Capsules?|Syrup|Injection)\b/i;
const LABEL_WORDS = /\b(B\.?\s*No|Batch|Lot|Exp|Mfg|Mfd|M\.?R\.?P|Lic|Manufactured|Marketed|Store|Keep)\b/i;

function fixOcr(text: string): string {
  return text
    .replace(/\b(B\.?\s*N)0\b/gi, "$1o")
    .replace(/\b(Batch\s*N)0\b/gi, "$1o")
    .replace(/\bEXP\b/g, "Exp");
}

function clean(v: string): string {
  return v.trim().replace(/[.,;:]+$/, "").trim();
}

function firstMatch(re: RegExp, lines: string[], joined: string, accept?: (v: string) => boolean): string | undefined {
  const sources = [...lines, joined];
  for (const src of sources) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(src))) {
      const v = clean(m[1] ?? "");
      if (v && (!accept || accept(v))) return v;
      if (m.index === re.lastIndex) re.lastIndex++;
    }
  }
  return undefined;
}

function manufacturerFrom(lines: string[], re: RegExp): string | undefined {
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(re);
    if (!m) continue;
    let rest = (m[1] ?? "").trim();
    if (!rest && lines[i + 1]) rest = lines[i + 1].trim();
    rest = rest.replace(/^M\/s\.?\s*/i, "");
    const comma = rest.indexOf(",");
    if (comma > 0) rest = rest.slice(0, comma);
    rest = clean(rest.slice(0, 60));
    if (rest.length >= 3) return rest;
  }
  return undefined;
}

function productFrom(lines: string[]): string | undefined {
  for (const line of lines) {
    if (FORM_RE.test(line) && /[A-Za-z]{3,}/.test(line) && !LABEL_WORDS.test(line)) {
      return clean(line).slice(0, 80);
    }
  }
  let best: string | undefined;
  for (const line of lines.slice(0, 5)) {
    const t = line.trim();
    if (t.length < 3 || t.length > 60) continue;
    if (!/[A-Za-z]{3,}/.test(t) || /^[\d\s.\-/]+$/.test(t)) continue;
    if (LABEL_WORDS.test(t)) continue;
    if (!best || t.length > best.length) best = t;
  }
  return best ? clean(best) : undefined;
}

export function parseLabel(inputLines: string[]): LabelData {
  const lines = inputLines.map((l) => fixOcr((l ?? "").replace(/\s+/g, " ").trim())).filter(Boolean);
  const joined = lines.join(" ");
  const out: LabelData = { rawLines: lines };

  const batch = firstMatch(BATCH_RE, lines, joined);
  if (batch) out.batch = batch.toUpperCase();

  const expiry = firstMatch(EXPIRY_RE, lines, joined, (v) => monthYear(v) !== null);
  if (expiry) out.expiry = expiry;

  const mfg = firstMatch(MFG_RE, lines, joined, (v) => monthYear(v) !== null);
  if (mfg) out.mfgDate = mfg;

  const mrp = firstMatch(MRP_RE, lines, joined);
  if (mrp) out.mrp = mrp;

  const lic = firstMatch(LICENCE_RE, lines, joined);
  if (lic) out.licenceNo = lic.toUpperCase();

  const mfr = manufacturerFrom(lines, MFR_RE) ?? manufacturerFrom(lines, MKT_RE);
  if (mfr) out.manufacturer = mfr;

  const product = productFrom(lines);
  if (product) out.productName = product;

  return out;
}
