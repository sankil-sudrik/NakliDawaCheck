import { describe, it, expect } from "vitest";
import { parseCode } from "../qr";

describe("parseCode: GS1", () => {
  it("parses a GS1 string with group separators", () => {
    const q = parseCode("01089012345678901727083110DPC2411\x1d21SER99", "DATA_MATRIX");
    expect(q.kind).toBe("gs1");
    expect(q.gtin).toBe("08901234567890");
    expect(q.expiry).toBe("270831");
    expect(q.batch).toBe("DPC2411");
  });
  it("parses a GS1 string without group separators (variable field last)", () => {
    const q = parseCode("0108901234567890" + "11250901" + "17270831" + "10DPC2411", "DATA_MATRIX");
    expect(q.kind).toBe("gs1");
    expect(q.batch).toBe("DPC2411");
    expect(q.mfgDate).toBe("250901");
  });
  it("parses human-readable GS1", () => {
    const q = parseCode("(01)08901234567890(17)270831(10)DPC2411", "QR_CODE");
    expect(q.kind).toBe("gs1");
    expect(q.batch).toBe("DPC2411");
    expect(q.expiry).toBe("270831");
  });
  it("recognises a symbology identifier prefix", () => {
    const q = parseCode("]d2" + "0108901234567890" + "10ABC123", "DATA_MATRIX");
    expect(q.kind).toBe("gs1");
    expect(q.batch).toBe("ABC123");
  });
  it("stops the batch at a group separator", () => {
    const q = parseCode("0108901234567890" + "10LOT77\x1d17270831", "DATA_MATRIX");
    expect(q.batch).toBe("LOT77");
    expect(q.expiry).toBe("270831");
  });
});

describe("parseCode: URL", () => {
  it("parses https URLs and the host", () => {
    const q = parseCode("https://verify.example.com/p/123", "QR_CODE");
    expect(q.kind).toBe("url");
    expect(q.urlHost).toBe("verify.example.com");
    expect(q.urlSecure).toBe(true);
  });
  it("flags explicit http as not secure", () => {
    expect(parseCode("http://example.com/x", "QR_CODE").urlSecure).toBe(false);
  });
  it("pulls batch and expiry from query params", () => {
    const q = parseCode("https://x.example.com/v?b=DPC2411&exp=10/2027", "QR_CODE");
    expect(q.batch).toBe("DPC2411");
    expect(q.expiry).toBe("10/2027");
  });
  it("handles bare www links", () => {
    const q = parseCode("www.example.com/check", "QR_CODE");
    expect(q.kind).toBe("url");
    expect(q.urlHost).toBe("www.example.com");
  });
});

describe("parseCode: key-value, barcode, plain", () => {
  it("parses semicolon separated key-value text", () => {
    const q = parseCode("Brand: Paracip 500; Batch No: DPC2411; Exp: 10/2027; Mfd by: Demo Pharma", "QR_CODE");
    expect(q.kind).toBe("keyvalue");
    expect(q.productName).toBe("Paracip 500");
    expect(q.batch).toBe("DPC2411");
    expect(q.expiry).toBe("10/2027");
    expect(q.manufacturer).toBe("Demo Pharma");
  });
  it("parses newline separated key-value text with B.No and Lic", () => {
    const q = parseCode("B.No.=AB123\nMfg Date=01/2025\nLic: MNB/05/123", "QR_CODE");
    expect(q.batch).toBe("AB123");
    expect(q.mfgDate).toBe("01/2025");
    expect(q.licenceNo).toBe("MNB/05/123");
  });
  it("parses a JSON payload", () => {
    const q = parseCode('{"batch":"XY99","expiry":"2027-08"}', "QR_CODE");
    expect(q.kind).toBe("keyvalue");
    expect(q.batch).toBe("XY99");
  });
  it("treats EAN-13 as a barcode with a GTIN only", () => {
    const q = parseCode("8901234567890", "EAN_13");
    expect(q.kind).toBe("barcode");
    expect(q.gtin).toBe("8901234567890");
    expect(q.batch).toBeUndefined();
  });
  it("falls back to plain", () => {
    expect(parseCode("hello world", "QR_CODE").kind).toBe("plain");
  });
});
