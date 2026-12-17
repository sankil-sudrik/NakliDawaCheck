import { z } from "zod";

// All app env vars use the APP_ prefix because Amplify blocks names starting with AWS_.
const schema = z.object({
  APP_REGION: z.string().min(1).default("ap-southeast-2"),
  APP_TABLE: z.string().min(1).default("NakliDawa"),
  APP_BUCKET: z.string().optional(),
  APP_BEDROCK_MODEL_ID: z.string().min(1).default("amazon.nova-lite-v1:0"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

/** Validated server-side environment. Throws a clear error if something is malformed. */
export function getEnv(): Env {
  if (!cached) {
    const parsed = schema.safeParse({
      APP_REGION: process.env.APP_REGION || undefined,
      APP_TABLE: process.env.APP_TABLE || undefined,
      APP_BUCKET: process.env.APP_BUCKET || undefined,
      APP_BEDROCK_MODEL_ID: process.env.APP_BEDROCK_MODEL_ID || undefined,
    });
    if (!parsed.success) throw new Error("Invalid environment configuration");
    cached = parsed.data;
  }
  return cached;
}
