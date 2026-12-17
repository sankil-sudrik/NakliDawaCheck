import { PutObjectCommand } from "@aws-sdk/client-s3";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "node:crypto";
import { getDdb, getS3 } from "../aws";
import { getEnv } from "../env";

export interface ReportInput {
  image: Buffer;
  verdict: string;
  extracted: unknown;
  checks: unknown;
  note?: string;
}

/** Stores a reported strip: photo -> S3, metadata -> DynamoDB (expires after 30 days). */
export async function saveReport(input: ReportInput): Promise<{ id: string }> {
  const env = getEnv();
  if (!env.APP_BUCKET) throw new Error("APP_BUCKET is not configured");

  const id = randomUUID();
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const s3Key = `reports/${yyyy}/${mm}/${id}.jpg`;

  await getS3().send(
    new PutObjectCommand({
      Bucket: env.APP_BUCKET,
      Key: s3Key,
      Body: input.image,
      ContentType: "image/jpeg",
      ServerSideEncryption: "AES256",
    }),
  );

  const ttl = Math.floor(now.getTime() / 1000) + 30 * 24 * 60 * 60;
  await getDdb().send(
    new PutCommand({
      TableName: env.APP_TABLE,
      Item: {
        PK: `REPORT#${id}`,
        SK: "META",
        createdAt: now.toISOString(),
        verdict: input.verdict,
        s3Key,
        extracted: input.extracted,
        checks: input.checks,
        note: (input.note ?? "").slice(0, 300),
        ttl,
      },
    }),
  );
  return { id };
}
