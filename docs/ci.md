# CI and Vercel

PixDisc mirrors **`plan-web-test` / `zendy-web-test`** (not plan/zendy prod):

| Layer | Behavior |
| --- | --- |
| **Vercel ↔ GitHub** | Stay linked. Do **not** `vercel git disconnect`. |
| **PR / non-`main`** | No Vercel builds (no previews). |
| **`main` push** | Vercel **Git integration** builds **production**. |
| **Actions on `main`** | None required for deploy — previews-off + Git integration is enough. Do **not** add a `deploy-vercel` poll/hook workflow. |
| **PR confidence** | [`pix-disc-pr.yml`](../.github/workflows/pix-disc-pr.yml) only — merge on **CI passed**, ignore Vercel on PRs. |

Prod projects (`plan-web`, `zendy-web`) use manual Actions `vercel deploy` / Ignored Build Step `exit 0` — **not** the PixDisc model.

## Deploy path

```
push to main
    → Vercel Git integration builds production (pix-disc)
```

No Actions deploy-hook / status-poller. Previews stay off via project settings + `vercel.json` below.

## Vercel project settings (already applied)

Exact strings as `plan-web-test` / `zendy-web-test`:

1. **`previewDeploymentsDisabled: true`**
2. **Ignored Build Step:** `[ "$VERCEL_GIT_COMMIT_REF" != "main" ]`  
   (non-`main` → exit 0 skip; `main` → exit 1 build)

Do **not** put this in `vercel.json` as `ignoreCommand` (overrides project setting — Zendy AGENTS.md).

## Repo `vercel.json`

Zendy test shape for git deploy gates, plus Fas 5 morning stock refill crons:

```json
"git": {
  "deploymentEnabled": {
    "main": true,
    "*": false
  }
},
"crons": [
  { "path": "/api/shop/refill", "schedule": "0 4 * * *" },
  { "path": "/api/shop/refill", "schedule": "0 5 * * *" }
]
```

Crons only run on **production** (main). Handler auth is `Authorization: Bearer $CRON_SECRET`; refill is idempotent per Europe/Stockholm calendar date and only applies during Stockholm hour 06 (04:00 UTC summer / 05:00 UTC winter).

## Pull requests

| Job | What |
| --- | --- |
| Typecheck | `npm run typecheck` |
| Unit tests | `npm test` |
| E2E | `npm run test:e2e` (includes **friends two-browser smoke**) |
| **CI passed** | Aggregate gate |

Friends gate (`e2e/friends-firebase-smoke.spec.ts`): host sees joiner → shared hole → avatars → synced throw. CI copies `.env.example` → `.env.local` so the Next build inlines **ONLINE RUM**. If the lobby shows **BARA DENNA FLIK**, the smoke **fails** with a clear message (does not skip in CI). Local-only: `npm run test:e2e:friends`.

**Fas 3:** one shared feature branch `cursor/fas3-friends-ready` → one PR to `main`. Workers push commits there; do not open separate PRs.

Manual: Actions → **pix-disc-pr** → Run workflow.
