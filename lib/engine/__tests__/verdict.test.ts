import { describe, it, expect } from "vitest";
import { decideVerdict } from "../verdict";
import { runChecks } from "../checks";
import { parseLabel } from "../label";
import { parseCode } from "../qr";
import { SAMPLES, runSample, getSample } from "../samples";
import type { Check, CheckId, CheckStatus, VisualResult } from "../types";

function chk(id: CheckId, status: CheckStatus, variant = "x"): Check {
  return { id, status, titleKey: `check.${id}.title`, detailKey: `check.${id}.${variant}`, params: {} };
}
const ALL: CheckId[] = [
  "qr_found", "batch_match", "expiry_match", "mfg_match", "expired",
  "flagged_batch", "label_complete", "qr_url", "visual",
];
function build(over: Partial<Record<CheckId, [CheckStatus, string?]>>): Check[] {
  return ALL.map((id) => {
    const o = over[id];
    return o ? chk(id, o[0], o[1]) : chk(id, "pass", "pass");
  });
}

describe("decideVerdict", () => {
  it("GREEN when everything passes", () => {
    const v = decideVerdict(build({}));
    expect(v.verdict).toBe("green");
    expect(v.reasonKey).toBe("reason.all_clear");
  });
  it("GREEN with some skips (QR missing, visual unavailable)", () => {
    const v = decideVerdict(build({ qr_found: ["skip"], visual: ["skip"], qr_url: ["skip"] }));
    expect(v.verdict).toBe("green");
  });
  it("RED on any fail", () => {
    for (const id of ["flagged_batch", "batch_match", "expiry_match", "expired"] as CheckId[]) {
      expect(decideVerdict(build({ [id]: ["fail", "fail"] })).verdict).toBe("red");
    }
  });
  it("picks the reason in priority order C6, C2, C3, C5", () => {
    const all = build({
      expired: ["fail", "expired"], expiry_match: ["fail", "fail"],
      batch_match: ["fail", "fail"], flagged_batch: ["fail", "fail"],
    });
    expect(decideVerdict(all).reasonKey).toBe("check.flagged_batch.fail");
    const noFlag = build({ expired: ["fail", "expired"], expiry_match: ["fail", "fail"], batch_match: ["fail", "fail"] });
    expect(decideVerdict(noFlag).reasonKey).toBe("check.batch_match.fail");
    const two = build({ expired: ["fail", "expired"], expiry_match: ["fail", "fail"] });
    expect(decideVerdict(two).reasonKey).toBe("check.expiry_match.fail");
    expect(decideVerdict(build({ expired: ["fail", "expired"] })).reasonKey).toBe("check.expired.expired");
  });
  it("RED beats AMBER", () => {
    const v = decideVerdict(build({ visual: ["warn", "warn"], expired: ["fail", "expired"] }));
    expect(v.verdict).toBe("red");
  });
  it("AMBER on any warn, using the first warn as the reason", () => {
    const v = decideVerdict(build({ mfg_match: ["warn", "warn"], visual: ["warn", "warn"] }));
    expect(v.verdict).toBe("amber");
    expect(v.reasonKey).toBe("check.mfg_match.warn");
  });
  it("AMBER 'not enough info' when label and comparisons are all skipped", () => {
    const v = decideVerdict(
      build({
        batch_match: ["skip"], expiry_match: ["skip"], label_complete: ["skip"],
        expired: ["warn", "unknown"],
      }),
    );
    expect(v.verdict).toBe("amber");
    expect(v.reasonKey).toBe("reason.not_enough_info");
  });
  it("AMBER 'not enough info' even with no warnings at all", () => {
    const v = decideVerdict(build({ batch_match: ["skip"], expiry_match: ["skip"], label_complete: ["skip"] }));
    expect(v.reasonKey).toBe("reason.not_enough_info");
  });
  it("a specific warning wins over 'not enough info'", () => {
    const v = decideVerdict(
      build({ batch_match: ["skip"], expiry_match: ["skip"], label_complete: ["skip"], flagged_batch: ["warn", "partial"] }),
    );
    expect(v.reasonKey).toBe("check.flagged_batch.partial");
  });
  it("falls back to the 'unknown expiry' warning when nothing else applies", () => {
    const v = decideVerdict(build({ expired: ["warn", "unknown"] }));
    expect(v.verdict).toBe("amber");
    expect(v.reasonKey).toBe("check.expired.unknown");
  });
  it("is GREEN with only one of C2/C3 skipped and C7 passing", () => {
    expect(decideVerdict(build({ batch_match: ["skip"] })).verdict).toBe("green");
  });
});

describe("AI can never lower or produce a verdict alone", () => {
  const label = parseLabel([
    "PARACIP 500 Tablets IP", "B.No.: DPC2411", "Mfg. 11/2024", "Exp. 10/2028",
    "MRP Rs. 18.00", "Mfg. Lic. No.: MNB/05/123", "Mfd. by: Demo Pharma Pvt Ltd",
  ]);
  const lookup = { matches: [], count: 3, latestMonth: "2026-11" };
  const now = new Date("2026-12-01T00:00:00Z");

  it("visual alone can never produce RED", () => {
    const visual: VisualResult = {
      available: true,
      observations: Array.from({ length: 5 }, () => ({ type: "tampering" as const, confidence: "high" as const, en: "a", hi: "b" })),
    };
    const v = decideVerdict(runChecks({ label, qr: null, lookup, visual, now }));
    expect(v.verdict).toBe("amber");
  });
  it("visual can raise GREEN to AMBER", () => {
    const base = decideVerdict(runChecks({ label, qr: null, lookup, visual: { available: true, observations: [] }, now }));
    const raised = decideVerdict(
      runChecks({ label, qr: null, lookup, visual: { available: true, observations: [{ type: "spelling", confidence: "high", en: "a", hi: "b" }] }, now }),
    );
    expect(base.verdict).toBe("green");
    expect(raised.verdict).toBe("amber");
  });
  it("a perfectly clean AI result cannot rescue a failed check", () => {
    const bad = runChecks({
      label, qr: parseCode("Batch: DPC9999", "QR_CODE"), lookup, visual: { available: true, observations: [] }, now,
    });
    expect(decideVerdict(bad).verdict).toBe("red");
  });
});

describe("sample scenarios", () => {
  for (const s of SAMPLES) {
    it(`${s.id} gives ${s.expected}`, () => {
      expect(runSample(s).verdict).toBe(s.expected);
    });
  }
  it("S2 is RED because the QR batch differs from the strip", () => {
    const r = runSample(getSample("S2")!);
    expect(r.reasonKey).toBe("check.batch_match.fail");
    expect(r.params.qr).toBe("AMV0925B");
    expect(r.params.strip).toBe("AMV0952B");
  });
  it("S3 is RED because the batch is flagged", () => {
    expect(runSample(getSample("S3")!).reasonKey).toBe("check.flagged_batch.fail");
  });
  it("S4 is AMBER with not_enough_info", () => {
    expect(runSample(getSample("S4")!).reasonKey).toBe("reason.not_enough_info");
  });
  it("never uses the words genuine/authentic/safe as a verdict reason", () => {
    for (const s of SAMPLES) {
      expect(runSample(s).reasonKey).not.toContain("genuine");
    }
  });
});
