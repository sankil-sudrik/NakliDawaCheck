import { describe, it, expect } from "vitest";
import { batchNorm, textNorm, monthYear, tokenOverlap, foldConfusables, monthIndex } from "../normalize";

describe("batchNorm", () => {
  it("uppercases and strips separators", () => {
    expect(batchNorm("dpc-2411")).toBe("DPC2411");
    expect(batchNorm(" A/B 12.3:4 ")).toBe("AB1234");
  });
  it("handles empty input", () => {
    expect(batchNorm("")).toBe("");
    expect(batchNorm(undefined)).toBe("");
  });
});

describe("textNorm", () => {
  it("drops punctuation and company filler words", () => {
    expect(textNorm("Demo Pharma Pvt. Ltd.")).toBe("demo");
    expect(textNorm("The Cipla Limited")).toBe("cipla");
  });
  it("collapses spaces", () => {
    expect(textNorm("  Paracip   500,  Tablets ")).toBe("paracip 500 tablets");
  });
});

describe("monthYear", () => {
  const cases: [string, string | null][] = [
    ["08/2027", "2027-08"],
    ["8/27", "2027-08"],
    ["08-2027", "2027-08"],
    ["AUG 2027", "2027-08"],
    ["Aug.2027", "2027-08"],
    ["AUG-27", "2027-08"],
    ["AUGUST 2027", "2027-08"],
    ["2027-08", "2027-08"],
    ["270831", "2027-08"],
    ["270800", "2027-08"],
    ["31/08/2027", "2027-08"],
    ["2027-08-31", "2027-08"],
    ["13/2027", null],
    ["hello", null],
    ["", null],
    ["XYZ 2027", null],
  ];
  for (const [input, expected] of cases) {
    it(`parses "${input}"`, () => {
      expect(monthYear(input)).toBe(expected);
    });
  }
  it("returns null for null/undefined", () => {
    expect(monthYear(null)).toBeNull();
    expect(monthYear(undefined)).toBeNull();
  });
});

describe("tokenOverlap", () => {
  it("is 1 for identical text and 0 for disjoint text", () => {
    expect(tokenOverlap("Paracip 500", "paracip 500")).toBe(1);
    expect(tokenOverlap("Paracip", "Metfor")).toBe(0);
  });
  it("is partial for partial overlap", () => {
    expect(tokenOverlap("DEMO Paracip 500 Tablets", "Paracip 500 Tablets IP")).toBeCloseTo(0.6, 5);
  });
  it("is 0 when either side is empty", () => {
    expect(tokenOverlap("", "abc")).toBe(0);
    expect(tokenOverlap(undefined, undefined)).toBe(0);
  });
});

describe("helpers", () => {
  it("folds OCR-confusable characters", () => {
    expect(foldConfusables("AMVO925B")).toBe(foldConfusables("AMV0925B"));
    expect(foldConfusables("AMV0925B")).not.toBe(foldConfusables("AMV0952B"));
  });
  it("computes month indexes", () => {
    expect(monthIndex("2027-03") - monthIndex("2027-01")).toBe(2);
  });
});
