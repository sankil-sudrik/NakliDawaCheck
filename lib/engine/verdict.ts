// The verdict is decided here, by plain code. AI can raise caution (via C9 -> warn) but can never lower it,
// and C9 can never produce RED because it has no "fail" path.
import type { Check, CheckId, VerdictResult } from "./types";

const FAIL_PRIORITY: CheckId[] = ["flagged_batch", "batch_match", "expiry_match", "expired"];

function byId(checks: Check[], id: CheckId): Check | undefined {
  return checks.find((c) => c.id === id);
}

export function decideVerdict(checks: Check[]): VerdictResult {
  const fails = checks.filter((c) => c.status === "fail");
  if (fails.length > 0) {
    const first =
      FAIL_PRIORITY.map((id) => fails.find((c) => c.id === id)).find((c): c is Check => Boolean(c)) ?? fails[0];
    return { verdict: "red", reasonKey: first.detailKey, params: first.params };
  }

  const warns = checks.filter((c) => c.status === "warn");
  // A warning that only says "couldn't read the expiry" is not a specific concern.
  const substantive = warns.filter((c) => !(c.id === "expired" && c.detailKey === "check.expired.unknown"));
  if (substantive.length > 0) {
    return { verdict: "amber", reasonKey: substantive[0].detailKey, params: substantive[0].params };
  }

  const c7 = byId(checks, "label_complete");
  const c2 = byId(checks, "batch_match");
  const c3 = byId(checks, "expiry_match");
  if (c7?.status === "skip" && c2?.status === "skip" && c3?.status === "skip") {
    return { verdict: "amber", reasonKey: "reason.not_enough_info", params: {} };
  }

  if (warns.length > 0) {
    return { verdict: "amber", reasonKey: warns[0].detailKey, params: warns[0].params };
  }

  return { verdict: "green", reasonKey: "reason.all_clear", params: {} };
}
