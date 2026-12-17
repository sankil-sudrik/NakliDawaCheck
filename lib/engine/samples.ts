// Fixtures for sample mode. They go through the SAME engine (parseLabel/parseCode + runChecks + decideVerdict)
// as a real check, but never touch AWS. The flagged-list lookup and AI observations come from the fixture.
import { runChecks } from "./checks";
import { parseLabel } from "./label";
import { parseCode } from "./qr";
import { decideVerdict } from "./verdict";
import type { CheckResponse, FlaggedLookup, QrData, Verdict, VisualResult } from "./types";

export type SampleId = "S1" | "S2" | "S3" | "S4";

export interface SampleFixture {
  id: SampleId;
  expected: Verdict;
  labelLines: string[];
  qrRaw: string | null;
  qrFormat: string;
  lookup: FlaggedLookup;
  visual: VisualResult;
  /** Fixed "today" so sample results never drift as the calendar moves. */
  now: string;
  /** Text shown on the SVG strip art. */
  art: { batch: string; exp: string; qr: boolean };
}

const DEMO_COUNT = 3;
const DEMO_LATEST = "2026-11";

export const SAMPLES: SampleFixture[] = [
  {
    id: "S1",
    expected: "green",
    labelLines: [
      "CARDIOZEN 50 Tablets IP",
      "B.No.: CZ3318A",
      "Mfg. Dt.: 03/2026",
      "Exp. Dt.: 03/2028",
      "M.R.P. Rs. 42.50 per 10 tablets",
      "Mfg. Lic. No.: MNB/05/221",
      "Mfd. by: Demo Lifesciences, Pune",
    ],
    qrRaw: "0108901234567890" + "11260301" + "17280331" + "10CZ3318A",
    qrFormat: "DATA_MATRIX",
    lookup: { matches: [], count: DEMO_COUNT, latestMonth: DEMO_LATEST },
    visual: {
      available: true,
      photoQuality: "good",
      observations: [],
      summaryEn: "The packaging looks clean and evenly printed.",
      summaryHi: "पैकेजिंग साफ़ और एक जैसी छपी दिख रही है।",
    },
    now: "2026-12-01T00:00:00Z",
    art: { batch: "CZ3318A", exp: "03/2028", qr: true },
  },
  {
    id: "S2",
    expected: "red",
    labelLines: [
      "AMLOVAS 5 Tablets IP",
      "B.No.: AMV0952B",
      "Mfg. Dt.: 09/2025",
      "Exp. Dt.: 08/2027",
      "M.R.P. Rs. 31.00 per 10 tablets",
      "Mfg. Lic. No.: MH/KD/1187",
      "Mfd. by: Demo Lifesciences, Nashik",
    ],
    qrRaw: "Brand: Amlovas 5; Batch: AMV0925B; Mfg: 09/2025; Exp: 08/2027; Manufacturer: Demo Lifesciences",
    qrFormat: "QR_CODE",
    lookup: { matches: [], count: DEMO_COUNT, latestMonth: DEMO_LATEST },
    visual: {
      available: true,
      photoQuality: "ok",
      observations: [
        {
          type: "print_quality",
          confidence: "high",
          en: "Batch number print looks heavier than the rest of the text.",
          hi: "Batch number की छपाई बाकी लिखावट से ज़्यादा गाढ़ी दिख रही है।",
        },
      ],
      summaryEn: "The batch number looks printed differently from the rest of the strip.",
      summaryHi: "Batch number बाकी strip से अलग तरह से छपा दिख रहा है।",
    },
    now: "2026-12-01T00:00:00Z",
    art: { batch: "AMV0952B", exp: "08/2027", qr: true },
  },
  {
    id: "S3",
    expected: "red",
    labelLines: [
      "DEMO Paracip 500 Tablets IP",
      "B.No.: DPC2411",
      "Mfg. Dt.: 11/2024",
      "Exp. Dt.: 10/2027",
      "M.R.P. Rs. 18.00 per 10 tablets",
      "Mfg. Lic. No.: GA/28/0456",
      "Mfd. by: Demo Pharma Pvt Ltd, Goa",
    ],
    qrRaw: "Batch: DPC2411; Mfg: 11/2024; Exp: 10/2027; Brand: DEMO Paracip 500",
    qrFormat: "QR_CODE",
    lookup: {
      matches: [
        {
          drugName: "DEMO Paracip 500 Tablets",
          batchNo: "DPC2411",
          batchNorm: "DPC2411",
          manufacturer: "Demo Pharma Pvt Ltd",
          reason: "SPURIOUS",
          reportedBy: "CDSCO",
          mfgDate: "2024-11",
          expDate: "2027-10",
          sourceMonth: "2026-11",
          isDemo: true,
        },
      ],
      count: DEMO_COUNT,
      latestMonth: DEMO_LATEST,
    },
    visual: {
      available: true,
      photoQuality: "good",
      observations: [],
      summaryEn: "No visible packaging problems.",
      summaryHi: "पैकेजिंग में कोई समस्या नहीं दिख रही।",
    },
    now: "2026-12-01T00:00:00Z",
    art: { batch: "DPC2411", exp: "10/2027", qr: true },
  },
  {
    id: "S4",
    expected: "amber",
    labelLines: ["Tab1et5", "B N", "xp 0"],
    qrRaw: null,
    qrFormat: "",
    lookup: { matches: [], count: DEMO_COUNT, latestMonth: DEMO_LATEST },
    visual: {
      available: true,
      photoQuality: "poor",
      observations: [],
      summaryEn: "The photo is too blurry to judge the packaging.",
      summaryHi: "फ़ोटो बहुत धुंधली है, पैकेजिंग परखी नहीं जा सकती।",
    },
    now: "2026-12-01T00:00:00Z",
    art: { batch: "— — —", exp: "— —", qr: false },
  },
];

export function getSample(id: string): SampleFixture | undefined {
  return SAMPLES.find((s) => s.id === id);
}

/** Runs a fixture through the real engine and returns a normal CheckResponse. */
export function runSample(fixture: SampleFixture): CheckResponse {
  const label = parseLabel(fixture.labelLines);
  const qr: QrData | null = fixture.qrRaw ? parseCode(fixture.qrRaw, fixture.qrFormat) : null;
  const checks = runChecks({
    qr,
    label,
    lookup: fixture.lookup,
    visual: fixture.visual,
    now: new Date(fixture.now),
  });
  const result = decideVerdict(checks);
  return {
    verdict: result.verdict,
    reasonKey: result.reasonKey,
    params: result.params,
    checks,
    extracted: { label, qr },
    visual: fixture.visual,
    flaggedListMeta: { count: fixture.lookup.count, latestMonth: fixture.lookup.latestMonth },
    timingsMs: {},
  };
}
