import { describe, it, expect } from "vitest";
import { runChecks, pickLookupBatch } from "../checks";
import { parseLabel } from "../label";
import { parseCode } from "../qr";
import type { Check, FlaggedLookup, VisualResult } from "../types";

const NOW = new Date("2026-12-01T00:00:00Z");
const GOOD_LABEL = [
  "PARACIP 500 Tablets IP",
  "B.No.: DPC2411",
  "Mfg. 11/2024",
  "Exp. 10/2028",
  "MRP Rs. 18.00",
  "Mfg. Lic. No.: MNB/05/123",
  "Mfd. by: Demo Pharma Pvt Ltd",
];
const CLEAN_LOOKUP: FlaggedLookup = { matches: [], count: 3, latestMonth: "2026-11" };
const NO_VISUAL: VisualResult = { available: false, observations: [] };
const OK_VISUAL: VisualResult = { available: true, photoQuality: "good", observations: [] };

function get(checks: Check[], id: Check["id"]): Check {
  const c = checks.find((x) => x.id === id);
  if (!c) throw new Error("missing check " + id);
  return c;
}

function run(opts: {
  label?: string[];
  qr?: string | null;
  lookup?: FlaggedLookup | null;
  visual?: VisualResult;
}) {
  return runChecks({
    label: parseLabel(opts.label ?? GOOD_LABEL),
    qr: opts.qr ? parseCode(opts.qr, "QR_CODE") : null,
    lookup: opts.lookup === undefined ? CLEAN_LOOKUP : opts.lookup,
    visual: opts.visual ?? OK_VISUAL,
    now: NOW,
  });
}

describe("runChecks order and shape", () => {
  it("returns the nine checks in the exact order", () => {
    const ids = run({}).map((c) => c.id);
    expect(ids).toEqual([
      "qr_found", "batch_match", "expiry_match", "mfg_match", "expired",
      "flagged_batch", "label_complete", "qr_url", "visual",
    ]);
  });
});

describe("C1 qr_found", () => {
  it("skips (not warns) when there is no QR", () => {
    expect(get(run({}), "qr_found").status).toBe("skip");
  });
  it("passes when a code was read", () => {
    expect(get(run({ qr: "Batch: DPC2411" }), "qr_found").status).toBe("pass");
  });
});

describe("C2 / C3 / C4 matching", () => {
  it("passes when batch matches ignoring punctuation", () => {
    expect(get(run({ qr: "Batch: DPC-2411" }), "batch_match").status).toBe("pass");
  });
  it("fails when batch differs, with evidence", () => {
    const c = get(run({ qr: "Batch: DPC2412" }), "batch_match");
    expect(c.status).toBe("fail");
    expect(c.evidence?.left).toBe("DPC2412");
    expect(c.evidence?.right).toBe("DPC2411");
  });
  it("only warns when the difference looks like an OCR confusion", () => {
    expect(get(run({ qr: "Batch: DPC9411" }), "batch_match").status).toBe("fail");
    expect(get(run({ qr: "Batch: DPC24I1" }), "batch_match").status).toBe("warn");
  });
  it("skips batch match when the QR has no batch", () => {
    expect(get(run({ qr: "Brand: Paracip" }), "batch_match").status).toBe("skip");
  });
  it("passes and fails expiry match", () => {
    expect(get(run({ qr: "Exp: 10/2028" }), "expiry_match").status).toBe("pass");
    expect(get(run({ qr: "Exp: 11/2028" }), "expiry_match").status).toBe("fail");
  });
  it("matches GS1 expiry against printed expiry", () => {
    const checks = run({ qr: "0108901234567890" + "17281031" + "10DPC2411" });
    expect(get(checks, "expiry_match").status).toBe("pass");
    expect(get(checks, "batch_match").status).toBe("pass");
  });
  it("only warns on a manufacturing date mismatch", () => {
    expect(get(run({ qr: "Mfg: 12/2024" }), "mfg_match").status).toBe("warn");
    expect(get(run({ qr: "Mfg: 11/2024" }), "mfg_match").status).toBe("pass");
  });
});

describe("C5 expired", () => {
  const lbl = (exp: string) => ["PARACIP Tablets", "B.No.: AB123", `Exp. ${exp}`];
  it("fails when expired", () => expect(get(run({ label: lbl("10/2026") }), "expired").status).toBe("fail"));
  it("warns when expiring within 2 months", () => {
    expect(get(run({ label: lbl("12/2026") }), "expired").status).toBe("warn");
    expect(get(run({ label: lbl("02/2027") }), "expired").status).toBe("warn");
  });
  it("passes when comfortably in date", () => expect(get(run({ label: lbl("03/2027") }), "expired").status).toBe("pass"));
  it("warns when the expiry could not be read", () => {
    const c = get(run({ label: ["PARACIP Tablets", "B.No.: AB123"] }), "expired");
    expect(c.status).toBe("warn");
    expect(c.detailKey).toBe("check.expired.unknown");
  });
  it("uses the QR expiry when the strip's could not be read", () => {
    expect(get(run({ label: ["PARACIP Tablets"], qr: "Exp: 10/2028" }), "expired").status).toBe("pass");
  });
});

describe("C6 flagged batch", () => {
  const hit = (drug: string, maker: string): FlaggedLookup => ({
    count: 3,
    latestMonth: "2026-11",
    matches: [
      {
        drugName: drug, batchNo: "DPC2411", batchNorm: "DPC2411", manufacturer: maker,
        reason: "SPURIOUS", reportedBy: "CDSCO", sourceMonth: "2026-11", isDemo: true,
      },
    ],
  });
  it("fails on batch + drug match", () => {
    const c = get(run({ lookup: hit("Paracip 500 Tablets", "Someone Else") }), "flagged_batch");
    expect(c.status).toBe("fail");
    expect(c.params.reason).toBe("SPURIOUS");
  });
  it("fails on batch + manufacturer match", () => {
    expect(get(run({ lookup: hit("Totally Different", "Demo Pharma Pvt Ltd") }), "flagged_batch").status).toBe("fail");
  });
  it("warns when only the batch number matches", () => {
    const c = get(run({ lookup: hit("Totally Different", "Other Maker") }), "flagged_batch");
    expect(c.status).toBe("warn");
    expect(c.detailKey).toBe("check.flagged_batch.partial");
  });
  it("passes when not listed, and reports list size", () => {
    const c = get(run({}), "flagged_batch");
    expect(c.status).toBe("pass");
    expect(c.params.count).toBe(3);
  });
  it("skips when there is no batch to look up", () => {
    expect(get(run({ label: ["PARACIP Tablets"] }), "flagged_batch").status).toBe("skip");
  });
  it("warns when the list could not be reached", () => {
    expect(get(run({ lookup: null }), "flagged_batch").status).toBe("warn");
  });
  it("prefers the printed batch for lookup", () => {
    expect(pickLookupBatch({ batch: "A1", rawLines: [] }, parseCode("Batch: B2", "QR_CODE"))).toBe("A1");
    expect(pickLookupBatch({ rawLines: [] }, parseCode("Batch: B2", "QR_CODE"))).toBe("B2");
  });
});

describe("C7 label completeness", () => {
  it("passes with 5+ details", () => expect(get(run({}), "label_complete").status).toBe("pass"));
  it("warns with 3-4 details", () => {
    expect(get(run({ label: ["B.No.: AB123", "Exp. 10/2028", "Mfg. 11/2024"] }), "label_complete").status).toBe("warn");
  });
  it("skips with 2 or fewer", () => {
    expect(get(run({ label: ["B.No.: AB123"] }), "label_complete").status).toBe("skip");
  });
});

describe("C8 QR link", () => {
  it("warns for link shorteners", () => expect(get(run({ qr: "https://bit.ly/abc" }), "qr_url").status).toBe("warn"));
  it("warns for subdomains of shorteners", () => expect(get(run({ qr: "https://x.tinyurl.com/a" }), "qr_url").status).toBe("warn"));
  it("warns for plain http", () => expect(get(run({ qr: "http://example.com/a" }), "qr_url").status).toBe("warn"));
  it("passes for https on a normal host", () => {
    const c = get(run({ qr: "https://verify.example.com/a" }), "qr_url");
    expect(c.status).toBe("pass");
    expect(c.params.host).toBe("verify.example.com");
  });
  it("skips when the QR is not a link", () => expect(get(run({ qr: "Batch: DPC2411" }), "qr_url").status).toBe("skip"));
});

describe("C9 visual", () => {
  const obs = (confidence: "high" | "medium" | "low") => ({
    type: "spelling" as const, confidence, en: "x", hi: "y",
  });
  it("skips when the AI is unavailable", () => expect(get(run({ visual: NO_VISUAL }), "visual").status).toBe("skip"));
  it("warns on a high-confidence observation", () => {
    const v: VisualResult = { available: true, observations: [obs("high")] };
    expect(get(run({ visual: v }), "visual").status).toBe("warn");
  });
  it("passes when only medium/low observations exist", () => {
    const v: VisualResult = { available: true, observations: [obs("medium"), obs("low")] };
    expect(get(run({ visual: v }), "visual").status).toBe("pass");
  });
  it("never produces a fail, whatever the AI says", () => {
    const v: VisualResult = { available: true, observations: Array.from({ length: 5 }, () => obs("high")) };
    expect(get(run({ visual: v }), "visual").status).toBe("warn");
  });
});
