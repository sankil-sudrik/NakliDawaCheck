// Normalizers used by the parsers and the checks. Pure functions only.

const MONTHS: Record<string, number> = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6,
  JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12,
};

const STOP_WORDS = new Set([
  "pvt", "ltd", "limited", "private", "pharma", "pharmaceuticals",
  "laboratories", "labs", "healthcare", "inc", "co", "the",
]);

/** Uppercase letters+digits only. Label prefixes ("B.No.") are handled by the label parser. */
export function batchNorm(s: string | null | undefined): string {
  return (s ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Lowercase, punctuation removed, spaces collapsed, company filler words dropped. */
export function textNorm(s: string | null | undefined): string {
  const cleaned = (s ?? "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  return cleaned
    .split(" ")
    .filter((w) => w && !STOP_WORDS.has(w))
    .join(" ");
}

function mk(year: number, month: number): string | null {
  if (!Number.isFinite(year) || month < 1 || month > 12) return null;
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

function fullYear(t: string): number {
  return t.length === 2 ? 2000 + parseInt(t, 10) : parseInt(t, 10);
}

/**
 * Returns "YYYY-MM" or null. Accepts 08/2027, 8/27, 08-2027, AUG 2027, Aug.2027,
 * AUG-27, AUGUST 2027, 2027-08, full dates (31/08/2027, 2027-08-31) and GS1 YYMMDD (270831, DD may be 00).
 */
export function monthYear(input: string | null | undefined): string | null {
  if (!input) return null;
  const s = input.trim().toUpperCase();
  if (!s) return null;
  let m: RegExpMatchArray | null;

  // GS1 YYMMDD
  if ((m = s.match(/^(\d{2})(\d{2})(\d{2})$/))) {
    return mk(2000 + parseInt(m[1], 10), parseInt(m[2], 10));
  }
  // 2027-08 or 2027-08-31
  if ((m = s.match(/^(\d{4})[\s.\-/](\d{1,2})(?:[\s.\-/]\d{1,2})?$/))) {
    return mk(parseInt(m[1], 10), parseInt(m[2], 10));
  }
  // 31/08/2027 (day first)
  if ((m = s.match(/^(\d{1,2})[\s.\-/](\d{1,2})[\s.\-/](\d{2}|\d{4})$/))) {
    return mk(fullYear(m[3]), parseInt(m[2], 10));
  }
  // 08/2027, 8/27
  if ((m = s.match(/^(\d{1,2})[\s.\-/](\d{2}|\d{4})$/))) {
    return mk(fullYear(m[2]), parseInt(m[1], 10));
  }
  // AUG 2027, Aug.2027, AUG-27, AUGUST 2027
  if ((m = s.match(/^([A-Z]{3,9})[\s.\-/]*(\d{2}|\d{4})$/))) {
    const idx = MONTHS[m[1].slice(0, 3)];
    if (!idx) return null;
    return mk(fullYear(m[2]), idx);
  }
  return null;
}

/** Months since year 0, for simple date arithmetic on "YYYY-MM". */
export function monthIndex(ym: string): number {
  const [y, mo] = ym.split("-").map((x) => parseInt(x, 10));
  return y * 12 + (mo - 1);
}

/** Jaccard similarity of textNorm tokens, 0..1. */
export function tokenOverlap(a: string | null | undefined, b: string | null | undefined): number {
  const ta = new Set(textNorm(a).split(" ").filter(Boolean));
  const tb = new Set(textNorm(b).split(" ").filter(Boolean));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  ta.forEach((t) => {
    if (tb.has(t)) inter++;
  });
  const union = ta.size + tb.size - inter;
  return union === 0 ? 0 : inter / union;
}

/** Folds characters that OCR often confuses, so we can tell a misread from a real mismatch. */
export function foldConfusables(s: string): string {
  return batchNorm(s)
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1")
    .replace(/S/g, "5")
    .replace(/B/g, "8")
    .replace(/Z/g, "2");
}
