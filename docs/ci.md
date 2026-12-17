# CI and Vercel

PixDisc mirrors **`plan-web-test` / `zendy-web-test`** (not plan/zendy prod):

| Layer | Behavior |
| --- | --- |
| **Vercel ↔ GitHub** | Stay linked. Do **not** `vercel git disconnect`. |
| **PR / non-`main`** | No Vercel builds (no previews). |
| **`main` push** | Vercel **Git integration** builds **production**. |
| **Actions on `main`** | [`deploy-vercel.yml`](../.github/workflows/deploy-vercel.yml) waits on that Vercel commit status (same as plan/zendy test). |
| **PR confidence** | [`pix-disc-pr.yml`](../.github/workflows/pix-disc-pr.yml) only — merge on **CI passed**, ignore Vercel on PRs. |

Prod projects (`plan-web`, `zendy-web`) use manual Actions `vercel deploy` / Ignored Build Step `exit 0` — **not** the PixDisc model.

## Deploy path (like plan/zendy test)

```
push to main
    → Vercel Git integration builds production (pix-disc)
    → Actions "Deploy (Vercel)" polls commit status until success

workflow_dispatch (Actions → Deploy (Vercel))
    → POST deploy hook (GitHub environment `vercel`, secret `VERCEL_DEPLOY_HOOK`)
    → same wait job
```

`deploy-vercel.yml` is **`push.branches: [main]` only** — it must not run (or red-check) feature/PR branches. Actions expressions in that file use **single quotes** (`github.event_name == 'workflow_dispatch'`); double quotes invalidate the workflow and GitHub then fails the check on every push.

Optional one-time setup for manual redeploy: create a Vercel Deploy Hook for production on project `pix-disc`, add GitHub Environment `vercel` with secret `VERCEL_DEPLOY_HOOK`.

## Vercel project settings (already applied)

Exact strings as `plan-web-test` / `zendy-web-test`:

1. **`previewDeploymentsDisabled: true`**
2. **Ignored Build Step:** `[ "$VERCEL_GIT_COMMIT_REF" != "main" ]`  
   (non-`main` → exit 0 skip; `main` → exit 1 build)

Do **not** put this in `vercel.json` as `ignoreCommand` (overrides project setting — Zendy AGENTS.md).

## Repo `vercel.json`

Zendy test shape:

```json
"git": {
  "deploymentEnabled": {
    "main": true,
    "*": false
  }
}
```

## Pull requests

| Job | What |
| --- | --- |
| Typecheck | `npm run typecheck` |
| Unit tests | `npm test` |
| E2E | `npm run test:e2e` (includes **friends two-browser smoke**) |
| **CI passed** | Aggregate gate |

Friends gate (`e2e/friends-firebase-smoke.spec.ts`): host sees joiner → shared hole → avatars → synced throw. CI copies `.env.example` → `.env.local` so the Next build inlines **FIREBASE RUM**. If the lobby shows **LOKALT RUM**, the smoke **fails** with a clear message (does not skip in CI). Local-only: `npm run test:e2e:friends`.

Manual: Actions → **pix-disc-pr** → Run workflow.
