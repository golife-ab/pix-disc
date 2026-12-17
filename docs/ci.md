# CI and Vercel

PixDisc follows the lean gate used by `golife-ab/plan` and `golife-ab/zendy`: **confidence on PRs in GitHub Actions**, **Vercel only builds `main`**.

## Do we disconnect Vercel from GitHub?

**No.** Keep the Vercel ↔ GitHub Git integration linked.

What we stop is **PR / non-`main` preview builds**, not the connection itself. That matches Zendy’s test web project and Anton's preferred model:

| Approach | Use? | Notes |
| --- | --- | --- |
| Keep Git linked + deploy only `main` | **Yes (this repo)** | Root `vercel.json` `git.deploymentEnabled` |
| Keep Git linked + Ignored Build Step `exit 0` | Prod-only pattern (Zendy prod) | Manual Actions deploy; do not put `ignoreCommand` in `vercel.json` (overrides project setting) |
| Fully disconnect Git | Plan **prod** only (`plan-web`) | Manual `vercel deploy`; not what PixDisc needs for a single hobby/prod project |

### What plan / zendy actually do

- **Zendy test** (`zendy-web-test`, `zendy-admin-test`): Git-connected. Builds on push to **`main`**. Root [`vercel.json`](https://github.com/golife-ab/zendy/blob/main/vercel.json) sets `git.deploymentEnabled.main = true` and `* = false` so feature/PR branches never deploy.
- **Zendy prod** (`zendy-web`, `zendy-admin`): Still Git-connected, but project Ignored Build Step is `exit 0` (no auto build). Deploy only via manual Actions workflows.
- **Plan test** (`plan-web-test`): Git integration deploys on `main` (path-filtered Actions wait/mirror). PR confidence is [`plan-pr`](https://github.com/golife-ab/plan/blob/main/.github/workflows/plan-pr.yml), not Vercel previews.
- **Plan prod** (`plan-web`): **Not** Git-linked; only manual deploy workflow. That is the exception, not the default for PixDisc.

PixDisc has one Vercel project. We use the **Zendy test** pattern: stay linked, build production on `main` only, run checks in Actions on every PR.

## Pull requests

Workflow: [`.github/workflows/pix-disc-pr.yml`](../.github/workflows/pix-disc-pr.yml)

| Job | What |
| --- | --- |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) |
| Unit tests | `npm test` (Vitest) |
| E2E | `npm run test:e2e` (Playwright + Chromium; builds Next from `.env.example`) |
| **CI passed** | Aggregate gate — use this as the required check if branch protection is enabled |

Manual re-run: Actions → **pix-disc-pr** → Run workflow.

Vercel commit status is **not** required on PRs (and should not appear once non-`main` deploys are disabled).

## Vercel config

Root [`vercel.json`](../vercel.json):

```json
"git": {
  "deploymentEnabled": {
    "main": true,
    "*": false
  }
}
```

- **PR / feature branches:** no Vercel build (saves minutes).
- **`main`:** Git integration deploys production as usual.

Do **not** add `ignoreCommand` in `vercel.json` unless you intend to override a project Ignored Build Step (same caveat as Zendy AGENTS.md).

## Why

Open PRs were creating Preview (+ Production on merge) deployments in parallel. Actions keep type/test/e2e confidence without a preview URL per push, while `main` still auto-deploys through the existing Git link.
