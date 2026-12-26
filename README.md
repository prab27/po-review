# Purchase order review

A one-screen app for checking purchase orders against an approved quote before accepting them.

## Run it

Needs Node 22 or later.

```sh
npm install
cp .env.example .env.local   # then add your Gemini key
npm run dev
```

`npm test` runs the tests. Without a key everything works except **Draft follow-up**, which reports that the draft is unavailable.

## Try the correction flow

1. Open PO-009. It starts as v1 in manual review.
2. Click **Deliver PO-009 v2**. v1 stays on screen, and the queue moves to v2.
3. Click **Approve v1**. It is blocked, and the quantity change from 10 to 12 is shown. Open v2 from there.
4. Click **Replay PO-009 v1**. It is ignored. The queue still has one PO-009, at v2.

## Which rule the queue uses

| Rule | Auto-clears / total | Incorrect / auto-clears | Scans: auto-clears / total | Scans: incorrect / auto-clears |
| --- | --- | --- | --- | --- |
| Exact match | 4 / 8 | 1 / 4 | 3 / 4 | 1 / 3 |
| **Exact match, digital only** (in use) | 1 / 8 | 0 / 1 | 0 / 4 | N/A |

PO-006 was misread at 0.98 confidence, the same score as the correct scan PO-005, so a confidence cut-off cannot separate them. The second rule sends every scan to an operator instead. The cost is a manual check on PO-005 and PO-007, which were fine. Eight orders is too small a sample to call either rule safe.

## How it is organised

- `src/logic/`: PO versions, clearance rules and evaluation, with tests
- `src/components/`, `src/app/`: review UI, and the `/api/draft` endpoint
- `src/server/`: Gemini call and prompt
- `data/`: PO, quote and verified outcome fixtures

Order state lives in the browser and resets on reload. `/api/draft` accepts only a PO number and version, then looks the fields up on the server. That keeps a public endpoint from passing arbitrary text to the LLM. Verified outcomes are used only for scoring, never by a rule or the prompt.

## Deploy to Vercel

Import the repository. Vercel detects Next.js. Add `GEMINI_API_KEY` as a **Sensitive** environment variable for Production, then deploy. If you add the key after deploying, redeploy.
