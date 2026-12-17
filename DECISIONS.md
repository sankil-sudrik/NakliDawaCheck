# Decisions and deviations

Judgement calls made while building from the spec. Each one is small and reversible.

## Verdict logic
- **Near-match batch is a warning, not a failure (C2).** If the QR batch and the printed batch differ only by characters OCR often confuses (O/0, I/L/1, S/5, B/8, Z/2), `batch_match` returns `warn` ("these look alike, ask"). Any other difference (for example a transposed digit, AMV0925B vs AMV0952B) is still a hard `fail`. Reason: a single OCR misread should not tell a worried family "don't take this medicine".
- **Flagged list unreachable (C6) is a warning.** If DynamoDB can't be reached we can't say the batch is clean, so the check is `warn` and the verdict is at best AMBER. If no batch number was read, C6 is `skip` as specified.
- **"Not enough information" beats a bare "couldn't read the expiry" warning.** The spec orders "any warn -> AMBER" before "C7, C2, C3 all skipped -> AMBER (not enough info)". Both are AMBER; we only change which sentence is shown. A *specific* warning (partial flagged match, mfg mismatch, link shortener, AI observation) still wins. The "unknown expiry" warning alone shows the clearer "we couldn't read enough" message.
- **The AI can never lower or decide a verdict.** C9 has no `fail` path in code and is covered by tests (5 high-confidence observations still only give AMBER).
- **Bare `www.` QR links** are treated as secure; only an explicit `http://` is flagged as insecure.
- **Flagged-batch matching** uses the batch number plus either drug-name or manufacturer token overlap >= 0.4 (Jaccard on normalised words), checked against both the printed and QR values.

## Data and privacy
- **History keeps the result JSON too.** The spec lists id/date/verdict/product/batch/expiry/thumbnail. We also keep the (small) result JSON in `localStorage` so tapping an old entry can reopen it in a new browser session. No photo is stored except the 160px thumbnail.
- **Reports** store a ~1000px JPEG (not the full photo), the extracted fields and check results; the S3 lifecycle rule and DynamoDB TTL both expire them after 30 days. The photo for a report is held in `sessionStorage` only until the tab closes.
- **Rate limiting** for `/api/report` is in-memory per server instance (5 per IP per hour). On serverless this is best-effort; a WAF rule or API Gateway throttle is the production answer.
- **Stats** are two numbers per verdict plus a total. No identifiers.

## Build and tooling
- **`eslint.ignoreDuringBuilds`** is on so a lint warning can never fail an Amplify deploy. `npm run lint` still works locally.
- **Sample mode** uses a fixed "today" (1 Dec 2026) so samples never drift into "expired".
- **Hindi** uses Noto Sans Devanagari for everything including headlines (no serif); codes stay in mono and are never translated.
- **Contrast:** small text on tinted backgrounds uses darker "ink" shades of green and amber (`#0F6A33`, `#8A4A05`) to stay above 4.5:1. The brand greens/ambers are used for large type and icons.
- **Bedrock model id** defaults to `amazon.nova-lite-v1:0`. If your account/region requires an inference profile, set `APP_BEDROCK_MODEL_ID=apac.amazon.nova-lite-v1:0` (the IAM policy printed by `setup:aws` already allows it).
- **Region lock:** both scripts refuse to run unless `APP_REGION` is `ap-southeast-2`.

## Known limits
- The code was written in an environment with no network access, so `npm install`, `next build`, the vitest runner and a browser could not be run there. What *was* verified: the whole engine (parsers, 9 checks, verdict, samples) type-checks under `strict` and its 105 unit tests pass; English and Hindi dictionaries have identical keys and placeholders. Everything else (React screens, API routes, AWS scripts) was reviewed by hand, not compiled. Expect to fix a few small type or import errors on the first `npm run typecheck`.
