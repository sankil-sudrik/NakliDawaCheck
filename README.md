# Nakli Dawa Check

> A 10-second check before you buy medicine for someone you love.

Photograph a medicine strip. The app compares the **QR code with the printed label**, looks the batch up in **CDSCO / state regulator flagged-batch lists**, checks expiry, and lets an AI point out **visible packaging red flags**. You get a clear **green / amber / red** answer with the reason and the evidence, in **English or Hindi**.

It **flags risk only**. It can never prove a medicine is genuine, and it never says so.

Built for **AWS Winter Hacks 2026**.

## The one rule: code decides, AI only explains

The verdict is computed by plain, unit-tested TypeScript from nine check results. The AI (Amazon Bedrock, Nova Lite) only describes what it sees. It can raise caution from green to amber, never lower it, and can never produce red on its own.

## The 9 checks

| # | Check | Pass / warn / fail |
|---|-------|--------------------|
| 1 | QR / 2D code found | pass, else skip |
| 2 | Batch: QR vs strip | match = pass, OCR-lookalike = warn, differ = **fail** |
| 3 | Expiry: QR vs strip | match = pass, differ = **fail** |
| 4 | Mfg date: QR vs strip | match = pass, differ = warn |
| 5 | Expired / expiring soon | past = **fail**, within 2 months = warn, unreadable = warn |
| 6 | CDSCO flagged batch | batch + drug/maker match = **fail**, batch only = warn |
| 7 | Mandatory label details readable | 5+ pass, 3-4 warn, fewer skip |
| 8 | QR link looks trustworthy | shortener or http = warn |
| 9 | AI packaging observations | any high-confidence = warn (never fail) |

Verdict: any fail = RED. Else any warn (or nothing readable) = AMBER. Else GREEN.

## Architecture

```mermaid
flowchart LR
  P["Phone (PWA)<br/>camera + QR decode in browser"] -->|"JPEG + QR text"| A["AWS Amplify Hosting<br/>Next.js route handlers"]
  A -->|DetectDocumentText| T["Amazon Textract"]
  A -->|Converse, image| B["Amazon Bedrock<br/>Nova Lite"]
  A -->|"batch lookup, stats"| D[("Amazon DynamoDB")]
  A -->|"reports only, 30-day expiry"| S[("Amazon S3")]
```

Textract and Bedrock run in parallel with the DynamoDB lookup where possible. All AWS resources live in **ap-southeast-2 (Sydney)**.

## Tech stack

Next.js 15 (App Router) + TypeScript (strict) + Tailwind CSS v4 + shadcn-style components (Radix), `motion` for animation, `@zxing/browser` for QR/Data Matrix decoding on the phone, AWS SDK v3, zod for validation, vitest for tests.

## Getting started

Prerequisites: Node 20+, the AWS CLI, and an AWS account.

```bash
npm install
cp .env.example .env.local

# 1. Sign in (no access keys are ever stored in this project)
aws login --profile nakli

# 2. Create the DynamoDB table and S3 bucket (idempotent). Copy the printed
#    APP_* values into .env.local
AWS_PROFILE=nakli npm run setup:aws

# 3. Load the demo flagged-batch list
AWS_PROFILE=nakli npm run ingest -- data/cdsco-alerts.csv

# 4. Run
AWS_PROFILE=nakli npm run dev
```

Open http://localhost:3000. The camera needs HTTPS or localhost. **No strip handy? Tap "Try a sample"**: four built-in scenarios (clean, QR mismatch, flagged batch, unreadable) run through the same engine without touching AWS.

### Bedrock model access
Make sure Amazon Nova Lite is enabled for your account in Sydney (Bedrock console, Model access). If invocation asks for an inference profile, set `APP_BEDROCK_MODEL_ID=apac.amazon.nova-lite-v1:0`.

### Environment variables

| Name | Purpose |
|------|---------|
| `APP_REGION` | `ap-southeast-2` (locked) |
| `APP_TABLE` | DynamoDB table, default `NakliDawa` |
| `APP_BUCKET` | S3 bucket for reported photos |
| `APP_BEDROCK_MODEL_ID` | default `amazon.nova-lite-v1:0` |
| `NEXT_PUBLIC_REPO_URL` | optional footer link |

The prefix is `APP_` because Amplify rejects variable names starting with `AWS_`.

## Deploy to AWS Amplify Hosting

1. Push this repo to GitHub.
2. Amplify console, **Create new app**, **Host web app**, pick the repo. Amplify detects Next.js (SSR) and uses `amplify.yml`.
3. Add the `APP_*` environment variables above (and `NEXT_PUBLIC_REPO_URL` if you like).
4. **Compute role:** Amplify app settings, IAM roles, create a service role for compute and attach the policy below. This is how the deployed app gets credentials; there are no keys.
5. Deploy. Open the Amplify URL on your phone and **Add to Home Screen**.

### Least-privilege IAM policy

`npm run setup:aws` prints this with your real table ARN and bucket name filled in.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": ["textract:DetectDocumentText"], "Resource": "*" },
    { "Effect": "Allow", "Action": ["bedrock:InvokeModel", "bedrock:Converse"],
      "Resource": ["arn:aws:bedrock:ap-southeast-2::foundation-model/amazon.nova-lite-v1:0",
                   "arn:aws:bedrock:*::foundation-model/amazon.nova-lite-v1:0",
                   "arn:aws:bedrock:ap-southeast-2:*:inference-profile/*"] },
    { "Effect": "Allow",
      "Action": ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:Query", "dynamodb:BatchWriteItem"],
      "Resource": ["arn:aws:dynamodb:ap-southeast-2:<account-id>:table/NakliDawa"] },
    { "Effect": "Allow", "Action": ["s3:PutObject"],
      "Resource": ["arn:aws:s3:::<your-bucket>/reports/*"] }
  ]
}
```

## Data model (single DynamoDB table `NakliDawa`, PK + SK strings, on-demand, TTL on `ttl`)

| PK | SK | Purpose |
|----|----|---------|
| `BATCH#<batchNorm>` | `SRC#<YYYY-MM>#<drugNorm>` | flagged batch lookup |
| `ALERTLIST` | `<YYYY-MM>#<batchNorm>#<drugNorm>` | newest-first listing for the Alerts page |
| `STATS` | `TOTAL` | anonymous counters |
| `REPORT#<uuid>` | `META` | reported strips (30-day TTL), photo in S3 |

Add a month's data by editing a CSV (see `data/cdsco-alerts.csv` for the columns) and re-running `npm run ingest -- your.csv`. Rows marked `is_demo=true` show a **DEMO DATA** badge. **The three shipped rows are fictional.** Replace them with real entries from the monthly drug alert PDFs on cdsco.gov.in before real-world use.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | unit tests (engine, parsers, CSV ingest) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run setup:aws` | create table + bucket, print env + IAM policy |
| `npm run ingest -- <csv>` | load flagged batches |
| `npm run icons` | regenerate PWA icons |

## Project layout

```
app/            pages (landing, check, result/[id], alerts, history, about) + api routes
components/     UI (ui/ = shadcn-style primitives), VerdictCard, CompareTable, ChecksList, Viewfinder...
lib/engine/     pure code: normalize, qr, label, checks, verdict, samples, tests
lib/ai/         Bedrock visual pass (display-only)
lib/db/         DynamoDB / S3 access
lib/i18n/       English + Hindi strings
scripts/        setup-aws, ingest-alerts, make-icons
```

## Privacy

Photos are processed in memory and are **not stored** unless you tap **Report this strip**; reports expire after 30 days. Scan history stays on your device. Stats are anonymous counters.

## What it can't do

It can't prove a medicine is genuine. A perfect copy with a copied QR and an unlisted batch will pass. The lists only cover samples regulators tested. OCR can misread text. QR formats vary by company. **Always ask your pharmacist.** See `DECISIONS.md` for design calls and known limits.

## Data sources

CDSCO and state drug regulator monthly drug alert lists (cdsco.gov.in). QR rule: G.S.R. 823(E), in force 1 August 2023 for the top 300 brands.

## License

MIT
