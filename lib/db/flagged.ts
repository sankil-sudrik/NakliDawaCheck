// Flagged-batch reads from DynamoDB. Server only.
import { QueryCommand } from "@aws-sdk/lib-dynamodb";
import { getDdb } from "../aws";
import { getEnv } from "../env";
import { batchNorm } from "../engine/normalize";
import type { FlaggedItem, FlaggedLookup } from "../engine/types";

const LIST_TTL_MS = 5 * 60 * 1000;
const MAX_ITEMS = 2000;

interface ListCache {
  at: number;
  items: FlaggedItem[];
}
const g = globalThis as unknown as { __ndcList?: ListCache };

function toItem(raw: Record<string, unknown>): FlaggedItem {
  return {
    drugName: String(raw.drugName ?? ""),
    batchNo: String(raw.batchNo ?? ""),
    batchNorm: String(raw.batchNorm ?? ""),
    manufacturer: String(raw.manufacturer ?? ""),
    manufacturerNorm: raw.manufacturerNorm ? String(raw.manufacturerNorm) : undefined,
    reason: (raw.reason as FlaggedItem["reason"]) ?? "NSQ",
    reportedBy: (raw.reportedBy as FlaggedItem["reportedBy"]) ?? "CDSCO",
    state: raw.state ? String(raw.state) : undefined,
    mfgDate: raw.mfgDate ? String(raw.mfgDate) : undefined,
    expDate: raw.expDate ? String(raw.expDate) : undefined,
    sourceMonth: String(raw.sourceMonth ?? ""),
    sourceUrl: raw.sourceUrl ? String(raw.sourceUrl) : undefined,
    isDemo: Boolean(raw.isDemo),
  };
}

/** All listing items (newest first), cached in memory for 5 minutes. */
export async function listFlagged(): Promise<FlaggedItem[]> {
  const now = Date.now();
  if (g.__ndcList && now - g.__ndcList.at < LIST_TTL_MS) return g.__ndcList.items;

  const items: FlaggedItem[] = [];
  let lastKey: Record<string, unknown> | undefined;
  do {
    const out = await getDdb().send(
      new QueryCommand({
        TableName: getEnv().APP_TABLE,
        KeyConditionExpression: "PK = :pk",
        ExpressionAttributeValues: { ":pk": "ALERTLIST" },
        ScanIndexForward: false,
        ExclusiveStartKey: lastKey,
      }),
    );
    for (const raw of out.Items ?? []) items.push(toItem(raw));
    lastKey = out.LastEvaluatedKey;
  } while (lastKey && items.length < MAX_ITEMS);

  g.__ndcList = { at: now, items };
  return items;
}

export async function getFlaggedMeta(): Promise<{ count: number; latestMonth: string | null }> {
  const items = await listFlagged();
  let latest: string | null = null;
  for (const i of items) if (i.sourceMonth && (!latest || i.sourceMonth > latest)) latest = i.sourceMonth;
  return { count: items.length, latestMonth: latest };
}

/** Items for one exact (normalised) batch number. */
export async function lookupBatch(batch: string): Promise<FlaggedItem[]> {
  const norm = batchNorm(batch);
  if (!norm) return [];
  const out = await getDdb().send(
    new QueryCommand({
      TableName: getEnv().APP_TABLE,
      KeyConditionExpression: "PK = :pk",
      ExpressionAttributeValues: { ":pk": `BATCH#${norm}` },
      Limit: 25,
    }),
  );
  return (out.Items ?? []).map(toItem);
}

/** Everything the check route needs for C6. Throws if DynamoDB is unreachable (caller maps that to null). */
export async function lookupFlagged(batch: string | undefined): Promise<FlaggedLookup> {
  const [matches, meta] = await Promise.all([batch ? lookupBatch(batch) : Promise.resolve([]), getFlaggedMeta()]);
  return { matches, count: meta.count, latestMonth: meta.latestMonth };
}
