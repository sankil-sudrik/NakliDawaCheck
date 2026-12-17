import { describe, it, expect } from "vitest";
import { parseCsv, rowsToItems, toDynamoItems } from "../../ingest";

const HEADER =
  "source_month,drug_name,batch_no,manufacturer,reason,reported_by,state,mfg_date,exp_date,source_url,is_demo";

describe("parseCsv", () => {
  it("handles quotes, commas in fields and CRLF", () => {
    const rows = parseCsv('a,b\r\n"x, y","say ""hi"""\r\n');
    expect(rows).toEqual([["a", "b"], ["x, y", 'say "hi"']]);
  });
  it("skips blank lines and a BOM", () => {
    expect(parseCsv("\uFEFFa,b\n\n1,2\n")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("rowsToItems", () => {
  it("converts the three demo rows", () => {
    const csv = [
      HEADER,
      "2026-11,DEMO Paracip 500 Tablets,DPC2411,Demo Pharma Pvt Ltd,SPURIOUS,CDSCO,,2024-11,2027-10,,true",
      "2026-11,DEMO Amlovas 5 Tablets,AMV0925B,Demo Lifesciences,NSQ,STATE,Maharashtra,2025-09,2027-08,,true",
      "2026-10,DEMO Metfor 500 SR,MTF25017,Demo Remedies,NSQ,CDSCO,,2025-01,2026-12,,true",
    ].join("\n");
    const r = rowsToItems(parseCsv(csv));
    expect(r.errors).toEqual([]);
    expect(r.items.length).toBe(3);
    expect(r.items[0].isDemo).toBe(true);
    expect(r.items[1].state).toBe("Maharashtra");
  });
  it("accepts several date formats and stores YYYY-MM", () => {
    const csv = [HEADER, "Nov 2026,Drug X,AB-12,Maker,not of standard quality,state,Goa,08/2027,AUG-2027,,false"].join("\n");
    const r = rowsToItems(parseCsv(csv));
    expect(r.errors).toEqual([]);
    expect(r.items[0].sourceMonth).toBe("2026-11");
    expect(r.items[0].mfgDate).toBe("2027-08");
    expect(r.items[0].expDate).toBe("2027-08");
    expect(r.items[0].batchNorm).toBe("AB12");
    expect(r.items[0].reason).toBe("NSQ");
  });
  it("skips duplicate rows", () => {
    const row = "2026-11,Drug X,AB12,Maker,NSQ,CDSCO,,,,,false";
    const r = rowsToItems(parseCsv([HEADER, row, row].join("\n")));
    expect(r.items.length).toBe(1);
    expect(r.duplicates).toBe(1);
  });
  it("reports bad rows without throwing", () => {
    const r = rowsToItems(parseCsv([HEADER, "nonsense,Drug X,AB12,Maker,WEIRD,CDSCO,,,,,false"].join("\n")));
    expect(r.items.length).toBe(0);
    expect(r.errors.length).toBe(1);
  });
  it("reports missing columns", () => {
    expect(rowsToItems(parseCsv("a,b\n1,2")).errors.length).toBe(1);
  });
});

describe("toDynamoItems", () => {
  it("produces the lookup item and the listing item", () => {
    const r = rowsToItems(parseCsv([HEADER, "2026-11,Drug X,AB12,Maker,NSQ,CDSCO,,,,,false"].join("\n")));
    const [a, b] = toDynamoItems(r.items[0]);
    expect(a.PK).toBe("BATCH#AB12");
    expect(String(a.SK).startsWith("SRC#2026-11#")).toBe(true);
    expect(b.PK).toBe("ALERTLIST");
    expect(b.SK).toBe("2026-11#AB12#drug x");
  });
});
