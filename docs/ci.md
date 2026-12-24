# CI and Vercel

PixDisc is deployed by the Vercel Git integration. Pull requests are checked by GitHub Actions only.

| Layer | Behavior |
| --- | --- |
| **Vercel ↔ GitHub** | Stay linked. Do **not** `vercel git disconnect`. |
| **PR / non-`main`** | No Vercel builds (no previews). |
| **`main` push** | Vercel **Git integration** builds **production**. |
| **Actions on `main`** | None required for deploy. Previews are off and the Git integration builds `main`. Do **not** add a `deploy-vercel` poll/hook workflow. |
| **PR confidence** | [`pix-disc-pr.yml`](../.github/workflows/pix-disc-pr.yml) only. Merge on **CI passed** and ignore Vercel on PRs. |

## Deploy path

```
push to main
    → Vercel Git integration builds production (pix-disc)
```

No Actions deploy hook or status poller. Previews stay off via the project settings and `vercel.json` below.

## Vercel project settings (already applied)

1. **`previewDeploymentsDisabled: true`**
2. **Ignored Build Step:** `[ "$VERCEL_GIT_COMMIT_REF" != "main" ]`
   (non-`main` → exit 0 skip; `main` → exit 1 build)

Do **not** put this in `vercel.json` as `ignoreCommand`, because that overrides the project setting.

## Repo `vercel.json`

Git deploy gates, plus the morning stock refill crons:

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

Manual: Actions → **pix-disc-pr** → Run workflow.
