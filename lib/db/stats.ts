import { GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { getDdb } from "../aws";
import { getEnv } from "../env";
import { getFlaggedMeta } from "./flagged";
import type { Verdict } from "../engine/types";

/** Anonymous counters only: no photo, no text, no user data. */
export async function incrementStats(verdict: Verdict): Promise<void> {
  await getDdb().send(
    new UpdateCommand({
      TableName: getEnv().APP_TABLE,
      Key: { PK: "STATS", SK: "TOTAL" },
      UpdateExpression: "ADD checks :one, #v :one",
      ExpressionAttributeNames: { "#v": verdict },
      ExpressionAttributeValues: { ":one": 1 },
    }),
  );
}

export interface Stats {
  checks: number;
  green: number;
  amber: number;
  red: number;
  flaggedCount: number;
  latestMonth: string | null;
}

export async function getStats(): Promise<Stats> {
  const [item, meta] = await Promise.all([
    getDdb().send(new GetCommand({ TableName: getEnv().APP_TABLE, Key: { PK: "STATS", SK: "TOTAL" } })),
    getFlaggedMeta(),
  ]);
  const n = (k: string) => Number(item.Item?.[k] ?? 0);
  return {
    checks: n("checks"),
    green: n("green"),
    amber: n("amber"),
    red: n("red"),
    flaggedCount: meta.count,
    latestMonth: meta.latestMonth,
  };
}
