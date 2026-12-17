// Loads a flagged-batch CSV into DynamoDB. Run: AWS_PROFILE=nakli npm run ingest -- data/cdsco-alerts.csv
import { readFileSync } from "node:fs";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { parseCsv, rowsToItems, toDynamoItems } from "../lib/ingest";
import { assertRegion, credentialHint, loadEnvFiles } from "./_env";

loadEnvFiles();

const region = process.env.APP_REGION || "ap-southeast-2";
const table = process.env.APP_TABLE || "NakliDawa";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function writeChunk(doc: DynamoDBDocumentClient, chunk: Record<string, unknown>[]): Promise<void> {
  let pending: Record<string, unknown>[] = chunk;
  for (let attempt = 0; pending.length > 0; attempt++) {
    if (attempt > 8) throw new Error(`Gave up after retries; ${pending.length} item(s) were not written.`);
    if (attempt > 0) await sleep(Math.min(100 * 2 ** attempt, 3000));
    const out = await doc.send(
      new BatchWriteCommand({ RequestItems: { [table]: pending.map((Item) => ({ PutRequest: { Item } })) } }),
    );
    const left = out.UnprocessedItems?.[table] ?? [];
    pending = left.map((r) => r.PutRequest?.Item as Record<string, unknown>).filter(Boolean);
  }
}

async function main() {
  assertRegion(region);
  const file = process.argv.slice(2).find((a) => !a.startsWith("-"));
  if (!file) {
    console.error("Usage: npm run ingest -- data/cdsco-alerts.csv");
    process.exit(1);
  }
  const { items, errors, duplicates } = rowsToItems(parseCsv(readFileSync(file, "utf8")));
  for (const e of errors) console.error(`! ${e}`);
  if (items.length === 0) {
    console.error("Nothing to write.");
    process.exit(1);
  }

  const doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region }), {
    marshallOptions: { removeUndefinedValues: true },
  });
  const all = items.flatMap(toDynamoItems);
  for (let i = 0; i < all.length; i += 25) await writeChunk(doc, all.slice(i, i + 25));

  console.log(`Ingested ${items.length} flagged batch(es) (${all.length} items) into ${table}.`);
  if (duplicates) console.log(`Skipped ${duplicates} duplicate row(s).`);
  if (errors.length) {
    console.error(`${errors.length} row(s) were skipped because of errors (see above).`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(credentialHint(e));
  process.exit(1);
});
