// QR / barcode payload parser. Pure code, tolerant of messy real-world data.
import { monthYear } from "./normalize";
import type { QrData } from "./types";

const GS = "\x1d";
const BARCODE_FORMATS = new Set(["EAN_13", "UPC_A", "EAN_8", "UPC_E"]);
const SYMBOLOGY_PREFIX = /^\](?:d2|Q3|C1|e0|d1|Q1)/;

const FIXED_AI_LENGTH: Record<string, number> = {
  "00": 18, "01": 14, "02": 14, "11": 6, "12": 6, "13": 6, "15": 6, "16": 6, "17": 6, "20": 2,
};

function compact(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

type KvField = "batch" | "expiry" | "mfgDate" | "productName" | "manufacturer" | "licenceNo";

const KEYS: Record<KvField, string[]> = {
  batch: ["batch", "batchno", "batchnumber", "bno", "lot", "lotno", "lotnumber"],
  expiry: ["exp", "expiry", "expdate", "expirydate", "usebefore", "expirationdate"],
  mfgDate: ["mfg", "mfd", "manufactured", "mfgdate", "mfddate", "manufacturingdate", "manufactureddate"],
  productName: ["brand", "brandname", "product", "productname", "genericname", "name"],
  manufacturer: ["manufacturer", "mfr", "mfdby", "manufacturedby", "marketedby", "mfgby"],
  licenceNo: ["lic", "licence", "license", "mfglic", "mfglicence", "mfglicense", "ml", "mfglicno", "licenceno", "licenseno"],
};

function fieldFor(key: string): KvField | null {
  const c = compact(key);
  for (const field of Object.keys(KEYS) as KvField[]) {
    if (KEYS[field].includes(c)) return field;
  }
  return null;
}

function isGs1(s: string, hadPrefix: boolean): boolean {
  if (hadPrefix) return true;
  if (s.includes(GS)) return true;
  if (/^\(\d{2,4}\)/.test(s)) return true;
  return /^01\d{14}\S+/.test(s);
}

function parseGs1(raw: string, format: string, body: string): QrData {
  const out: QrData = { raw, format, kind: "gs1" };
  const apply = (ai: string, value: string) => {
    const v = value.trim();
    if (!v) return;
    if (ai === "01") out.gtin = v;
    else if (ai === "10") out.batch = v;
    else if (ai === "17") out.expiry = v;
    else if (ai === "11") out.mfgDate = v;
  };

  if (/\(\d{2,4}\)/.test(body)) {
    const re = /\((\d{2,4})\)([^()]*)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body))) apply(m[1], m[2].replace(new RegExp(GS, "g"), ""));
  } else {
    let i = 0;
    while (i < body.length) {
      if (body[i] === GS) {
        i++;
        continue;
      }
      const ai = body.slice(i, i + 2);
      i += 2;
      const fixed = FIXED_AI_LENGTH[ai];
      if (fixed) {
        apply(ai, body.slice(i, i + fixed));
        i += fixed;
      } else if (ai === "10" || ai === "21") {
        const end = body.indexOf(GS, i);
        const stop = end === -1 ? body.length : end;
        apply(ai, body.slice(i, Math.min(stop, i + 20)));
        i = Math.min(stop, i + 20);
      } else {
        // Unknown AI: skip to the next group separator, or stop.
        const end = body.indexOf(GS, i);
        if (end === -1) break;
        i = end + 1;
      }
    }
  }
  // Expiry / mfg stay as the raw YYMMDD text; make them readable only if valid.
  if (out.expiry && !monthYear(out.expiry)) delete out.expiry;
  if (out.mfgDate && !monthYear(out.mfgDate)) delete out.mfgDate;
  return out;
}

function parseUrl(raw: string, format: string): QrData {
  const out: QrData = { raw, format, kind: "url" };
  const explicit = /^https?:\/\//i.test(raw.trim());
  const withScheme = explicit ? raw.trim() : `https://${raw.trim()}`;
  out.url = raw.trim();
  try {
    const u = new URL(withScheme);
    out.urlHost = u.hostname.toLowerCase();
    out.urlSecure = explicit ? u.protocol === "https:" : true;
    const q = (names: string[]) => {
      for (const [k, v] of u.searchParams.entries()) {
        if (names.includes(k.toLowerCase()) && v.trim()) return v.trim();
      }
      return undefined;
    };
    const batch = q(["b", "batch", "bn", "lot", "batchno"]);
    const exp = q(["exp", "expiry", "expdate"]);
    const mfg = q(["mfg", "mfd", "mfgdate"]);
    if (batch) out.batch = batch;
    if (exp && monthYear(exp)) out.expiry = exp;
    if (mfg && monthYear(mfg)) out.mfgDate = mfg;
  } catch {
    out.urlHost = undefined;
  }
  return out;
}

function flattenJson(value: unknown, into: string[]): void {
  if (!value || typeof value !== "object") return;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "string" || typeof v === "number") into.push(`${k}: ${v}`);
    else flattenJson(v, into);
  }
}

function parseKeyValue(raw: string, format: string): QrData | null {
  let parts: string[];
  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) {
    try {
      parts = [];
      flattenJson(JSON.parse(trimmed), parts);
    } catch {
      parts = trimmed.split(/[\r\n;|]+/);
    }
  } else {
    parts = trimmed.split(/[\r\n;|]+/);
  }
  const out: QrData = { raw, format, kind: "keyvalue" };
  let hits = 0;
  for (const part of parts) {
    const idx = part.search(/[:=]/);
    if (idx <= 0) continue;
    const key = part.slice(0, idx);
    const value = part.slice(idx + 1).trim();
    if (!value) continue;
    const field = fieldFor(key);
    if (!field) continue;
    if (out[field] === undefined) {
      out[field] = value;
      hits++;
    }
  }
  if (hits === 0) return null;
  return out;
}

export function parseCode(raw: string, format: string): QrData {
  const text = raw ?? "";
  const trimmed = text.trim();

  if (BARCODE_FORMATS.has(format) && /^\d{8,13}$/.test(trimmed)) {
    return { raw: text, format, kind: "barcode", gtin: trimmed };
  }
  if (/^(https?:\/\/|www\.)/i.test(trimmed)) return parseUrl(text, format);

  const hadPrefix = SYMBOLOGY_PREFIX.test(trimmed);
  const body = hadPrefix ? trimmed.replace(SYMBOLOGY_PREFIX, "") : trimmed;
  if (isGs1(body, hadPrefix)) return parseGs1(text, format, body);

  if (/^\d{12,13}$/.test(trimmed)) return { raw: text, format, kind: "barcode", gtin: trimmed };

  const kv = parseKeyValue(text, format);
  if (kv) return kv;
  return { raw: text, format, kind: "plain" };
}
