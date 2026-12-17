import { describe, it, expect } from "vitest";
import { parseLabel } from "../label";

const FIXTURES: Record<string, string[]> = {
  clean: [
    "PARACIP 500 Tablets IP",
    "B.No.:DPC2411",
    "MFG. 11/2024",
    "EXP. 10/2027",
    "M.R.P. Rs. 18.00 per 10 tablets",
    "Mfg.Lic.No.: MNB/05/123",
    "Mfd. by: Demo Pharma Pvt Ltd, Mumbai",
  ],
  oneLine: ["AMLOVAS 5 Tablets", "Batch No. AMV0925B Mfg. Dt. AUG 2025 Exp. Dt. AUG 2027", "MRP ₹ 31.00"],
  split: ["METFOR 500 SR Tablets", "B.No.", "MTF25017", "Exp.Dt.: DEC-26", "Marketed by: Demo Remedies, Delhi"],
  noisy: ["CALPOL Tablet", "B.N0.: CP7788X", "Mfd.: 01/25", "Expiry Date: 12/2026", "Lic. No.: KD/45/6789"],
  lot: ["ZYMOX Capsules", "LOT: ZX1234", "Use before 06-2028", "M.L. 25/1021"],
  empty: ["...", "!!"],
};

describe("parseLabel", () => {
  it("reads a clean label with compact separators", () => {
    const l = parseLabel(FIXTURES.clean);
    expect(l.batch).toBe("DPC2411");
    expect(l.mfgDate).toBe("11/2024");
    expect(l.expiry).toBe("10/2027");
    expect(l.mrp).toBe("18.00");
    expect(l.licenceNo).toBe("MNB/05/123");
    expect(l.manufacturer).toBe("Demo Pharma Pvt Ltd");
    expect(l.productName).toBe("PARACIP 500 Tablets IP");
  });
  it("reads everything from one crowded line", () => {
    const l = parseLabel(FIXTURES.oneLine);
    expect(l.batch).toBe("AMV0925B");
    expect(l.mfgDate).toBe("AUG 2025");
    expect(l.expiry).toBe("AUG 2027");
    expect(l.mrp).toBe("31.00");
  });
  it("joins a batch label and value split across lines", () => {
    const l = parseLabel(FIXTURES.split);
    expect(l.batch).toBe("MTF25017");
    expect(l.expiry).toBe("DEC-26");
    expect(l.manufacturer).toBe("Demo Remedies");
  });
  it("tolerates OCR noise like B.N0.", () => {
    const l = parseLabel(FIXTURES.noisy);
    expect(l.batch).toBe("CP7788X");
    expect(l.mfgDate).toBe("01/25");
    expect(l.expiry).toBe("12/2026");
    expect(l.licenceNo).toBe("KD/45/6789");
  });
  it("reads Lot, Use before and M.L.", () => {
    const l = parseLabel(FIXTURES.lot);
    expect(l.batch).toBe("ZX1234");
    expect(l.expiry).toBe("06-2028");
    expect(l.licenceNo).toBe("25/1021");
    expect(l.productName).toBe("ZYMOX Capsules");
  });
  it("returns nothing for garbage", () => {
    const l = parseLabel(FIXTURES.empty);
    expect(l.batch).toBeUndefined();
    expect(l.expiry).toBeUndefined();
    expect(l.manufacturer).toBeUndefined();
  });
  it("does not read 'Mfg. Lic.' as a manufacturing date", () => {
    const l = parseLabel(["Mfg. Lic. No.: ABC/12/345"]);
    expect(l.mfgDate).toBeUndefined();
    expect(l.licenceNo).toBe("ABC/12/345");
  });
  it("ignores a 'Batch' word without a number", () => {
    expect(parseLabel(["Batch Number"]).batch).toBeUndefined();
  });
  it("ignores an unparseable expiry", () => {
    expect(parseLabel(["Exp. Date: ABC 12"]).expiry).toBeUndefined();
  });
});
