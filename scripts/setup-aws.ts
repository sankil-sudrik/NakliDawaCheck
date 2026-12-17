// Idempotent AWS setup: DynamoDB table (+TTL), S3 report bucket (private, 30-day expiry, SSE-S3).
// Run: AWS_PROFILE=nakli npm run setup:aws
import {
  CreateTableCommand,
  DescribeTableCommand,
  DynamoDBClient,
  UpdateTimeToLiveCommand,
  waitUntilTableExists,
} from "@aws-sdk/client-dynamodb";
import {
  CreateBucketCommand,
  HeadBucketCommand,
  ListBucketsCommand,
  PutBucketEncryptionCommand,
  PutBucketLifecycleConfigurationCommand,
  PutPublicAccessBlockCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { assertRegion, credentialHint, loadEnvFiles } from "./_env";

loadEnvFiles();

const region = process.env.APP_REGION || "ap-southeast-2";
const table = process.env.APP_TABLE || "NakliDawa";
const modelId = process.env.APP_BEDROCK_MODEL_ID || "amazon.nova-lite-v1:0";
const BUCKET_PREFIX = "nakli-dawa-reports-";

function randomSuffix(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

const errName = (e: unknown) => (e as { name?: string })?.name ?? "";

async function ensureTable(ddb: DynamoDBClient): Promise<string> {
  let arn: string | undefined;
  try {
    const d = await ddb.send(new DescribeTableCommand({ TableName: table }));
    arn = d.Table?.TableArn;
    console.log(`DynamoDB table "${table}" already exists.`);
  } catch (e) {
    if (errName(e) !== "ResourceNotFoundException") throw e;
    console.log(`Creating DynamoDB table "${table}" (on-demand)...`);
    const c = await ddb.send(
      new CreateTableCommand({
        TableName: table,
        BillingMode: "PAY_PER_REQUEST",
        AttributeDefinitions: [
          { AttributeName: "PK", AttributeType: "S" },
          { AttributeName: "SK", AttributeType: "S" },
        ],
        KeySchema: [
          { AttributeName: "PK", KeyType: "HASH" },
          { AttributeName: "SK", KeyType: "RANGE" },
        ],
      }),
    );
    arn = c.TableDescription?.TableArn;
  }
  await waitUntilTableExists({ client: ddb, maxWaitTime: 180 }, { TableName: table });
  try {
    await ddb.send(
      new UpdateTimeToLiveCommand({
        TableName: table,
        TimeToLiveSpecification: { Enabled: true, AttributeName: "ttl" },
      }),
    );
    console.log('Enabled TTL on attribute "ttl".');
  } catch (e) {
    if (errName(e) === "ValidationException") console.log('TTL on "ttl" is already enabled.');
    else throw e;
  }
  if (!arn) {
    const d = await ddb.send(new DescribeTableCommand({ TableName: table }));
    arn = d.Table?.TableArn;
  }
  return arn ?? `arn:aws:dynamodb:${region}:<account-id>:table/${table}`;
}

async function findOrChooseBucket(s3: S3Client): Promise<{ name: string; exists: boolean }> {
  const given = process.env.APP_BUCKET;
  if (given && !/xxxxxx$/.test(given)) {
    try {
      await s3.send(new HeadBucketCommand({ Bucket: given }));
      return { name: given, exists: true };
    } catch {
      return { name: given, exists: false };
    }
  }
  try {
    const list = await s3.send(new ListBucketsCommand({}));
    const found = (list.Buckets ?? []).find((b) => b.Name?.startsWith(BUCKET_PREFIX));
    if (found?.Name) return { name: found.Name, exists: true };
  } catch {
    // ListBuckets may be denied; fall through and create a new bucket.
  }
  return { name: `${BUCKET_PREFIX}${randomSuffix()}`, exists: false };
}

async function ensureBucket(s3: S3Client): Promise<string> {
  const { name, exists } = await findOrChooseBucket(s3);
  if (exists) console.log(`S3 bucket "${name}" already exists.`);
  else {
    console.log(`Creating S3 bucket "${name}" in ${region}...`);
    await s3.send(
      new CreateBucketCommand({ Bucket: name, CreateBucketConfiguration: { LocationConstraint: region as never } }),
    );
  }
  await s3.send(
    new PutPublicAccessBlockCommand({
      Bucket: name,
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        IgnorePublicAcls: true,
        BlockPublicPolicy: true,
        RestrictPublicBuckets: true,
      },
    }),
  );
  await s3.send(
    new PutBucketEncryptionCommand({
      Bucket: name,
      ServerSideEncryptionConfiguration: {
        Rules: [{ ApplyServerSideEncryptionByDefault: { SSEAlgorithm: "AES256" } }],
      },
    }),
  );
  await s3.send(
    new PutBucketLifecycleConfigurationCommand({
      Bucket: name,
      LifecycleConfiguration: {
        Rules: [
          {
            ID: "expire-reports-30-days",
            Status: "Enabled",
            Filter: { Prefix: "reports/" },
            Expiration: { Days: 30 },
            AbortIncompleteMultipartUpload: { DaysAfterInitiation: 1 },
          },
        ],
      },
    }),
  );
  console.log("Bucket is private, encrypted (SSE-S3) and objects expire after 30 days.");
  return name;
}

function policy(tableArn: string, bucket: string) {
  return {
    Version: "2012-10-17",
    Statement: [
      { Sid: "Textract", Effect: "Allow", Action: ["textract:DetectDocumentText"], Resource: "*" },
      {
        Sid: "BedrockNovaLite",
        Effect: "Allow",
        Action: ["bedrock:InvokeModel", "bedrock:Converse"],
        Resource: [
          `arn:aws:bedrock:${region}::foundation-model/${modelId.replace(/^(apac|us|eu|global)\./, "")}`,
          "arn:aws:bedrock:*::foundation-model/amazon.nova-lite-v1:0",
          `arn:aws:bedrock:${region}:*:inference-profile/*`,
        ],
      },
      {
        Sid: "DynamoDB",
        Effect: "Allow",
        Action: ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:Query", "dynamodb:BatchWriteItem"],
        Resource: [tableArn],
      },
      { Sid: "S3Reports", Effect: "Allow", Action: ["s3:PutObject"], Resource: [`arn:aws:s3:::${bucket}/reports/*`] },
    ],
  };
}

async function main() {
  assertRegion(region);
  console.log(`Region: ${region}   Profile: ${process.env.AWS_PROFILE ?? "(default credential chain)"}`);
  const ddb = new DynamoDBClient({ region });
  const s3 = new S3Client({ region });

  const tableArn = await ensureTable(ddb);
  const bucket = await ensureBucket(s3);

  console.log("\n=== Paste into .env.local AND into Amplify environment variables ===");
  console.log(`APP_REGION=${region}`);
  console.log(`APP_TABLE=${table}`);
  console.log(`APP_BUCKET=${bucket}`);
  console.log(`APP_BEDROCK_MODEL_ID=${modelId}`);
  console.log("\n=== IAM policy for the Amplify compute role (least privilege) ===");
  console.log(JSON.stringify(policy(tableArn, bucket), null, 2));
  console.log("\nNext: AWS_PROFILE=nakli npm run ingest -- data/cdsco-alerts.csv");
}

main().catch((e) => {
  console.error(credentialHint(e));
  process.exit(1);
});
