// Singleton AWS clients. Credentials always come from the SDK default chain:
// locally `aws login --profile nakli` (AWS_PROFILE=nakli), on Amplify the IAM compute role.
// Never pass credentials explicitly.
import { BedrockRuntimeClient } from "@aws-sdk/client-bedrock-runtime";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { S3Client } from "@aws-sdk/client-s3";
import { TextractClient } from "@aws-sdk/client-textract";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { getEnv } from "./env";

interface Clients {
  textract?: TextractClient;
  bedrock?: BedrockRuntimeClient;
  ddb?: DynamoDBDocumentClient;
  s3?: S3Client;
}

// Keep clients on globalThis so Next.js dev hot-reload doesn't create new ones each time.
const g = globalThis as unknown as { __ndcClients?: Clients };
const clients: Clients = (g.__ndcClients ??= {});

export function getTextract(): TextractClient {
  return (clients.textract ??= new TextractClient({ region: getEnv().APP_REGION }));
}

export function getBedrock(): BedrockRuntimeClient {
  return (clients.bedrock ??= new BedrockRuntimeClient({ region: getEnv().APP_REGION }));
}

export function getDdb(): DynamoDBDocumentClient {
  return (clients.ddb ??= DynamoDBDocumentClient.from(new DynamoDBClient({ region: getEnv().APP_REGION }), {
    marshallOptions: { removeUndefinedValues: true, convertClassInstanceToMap: true },
  }));
}

export function getS3(): S3Client {
  return (clients.s3 ??= new S3Client({ region: getEnv().APP_REGION }));
}
