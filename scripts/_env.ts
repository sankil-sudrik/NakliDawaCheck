// Tiny .env loader for scripts (Next.js only loads .env files for the app itself).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export function loadEnvFiles(): void {
  for (const name of [".env.local", ".env"]) {
    const file = path.resolve(process.cwd(), name);
    if (!existsSync(file)) continue;
    for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq < 1) continue;
      const key = line.slice(0, eq).trim();
      const value = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
      if (process.env[key] === undefined) process.env[key] = value;
    }
  }
}

export const REQUIRED_REGION = "ap-southeast-2";

/** The project is locked to Sydney by a guardrail. Never create resources elsewhere. */
export function assertRegion(region: string): void {
  if (region !== REQUIRED_REGION) {
    console.error(`Refusing to run: APP_REGION is "${region}" but this project is locked to ${REQUIRED_REGION}.`);
    process.exit(1);
  }
}

export function credentialHint(err: unknown): string {
  const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
  if (/credential|token|expired|sso|login/i.test(msg)) {
    return `${msg}\n\nNo AWS credentials found. Run:\n  aws login --profile nakli\nthen re-run with AWS_PROFILE=nakli (e.g. AWS_PROFILE=nakli npm run setup:aws).`;
  }
  return msg;
}
