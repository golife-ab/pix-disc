# CI and Vercel

Strict mirror of `golife-ab/plan` / `golife-ab/zendy` **test** web projects:

- **Keep** Vercel ↔ GitHub linked (do **not** `vercel git disconnect`).
- **No preview deployments at all** — Vercel must not build PR/feature branches.
- **Production only on `main`.**
- **PR confidence** = GitHub Actions (`pix-disc-pr`), not Vercel.

## Do we disconnect Vercel from GitHub?

**No.** Disconnect is the Plan/Zendy **prod** exception (`plan-web` / formerly manual-only prods), not the test-web model PixDisc follows.

| Project | Git linked? | Previews | Auto build |
| --- | --- | --- | --- |
| **pix-disc (this)** | Yes | **Off** | Production on `main` only |
| `zendy-web-test` / `plan-web-test` | Yes | Off (`previewDeploymentsDisabled`) | `main` only via Ignored Build Step |
| `zendy-web` / `plan-web` (prod) | Often unlinked + `exit 0` ignore | Off | Manual Actions deploy |

## Vercel project settings (source of truth for “no previews”)

Applied on Vercel project `pix-disc` (same as plan/zendy test):

1. **`previewDeploymentsDisabled: true`** — no Preview environment builds.
2. **Ignored Build Step** (exact plan/zendy-test string):

   ```bash
   [ "$VERCEL_GIT_COMMIT_REF" != "main" ]
   ```

   Bash `[` exit codes: non-`main` → `0` → **skip**; `main` → `1` → **build production**.

Do **not** put this in `vercel.json` as `ignoreCommand` — that overrides the project setting (Zendy AGENTS.md caveat).

## Repo config

Root [`vercel.json`](../vercel.json) (Zendy test shape; defense in depth with the project settings above):

```json
"git": {
  "deploymentEnabled": {
    "main": true,
    "*": false
  }
}
```

## Pull requests

Workflow: [`.github/workflows/pix-disc-pr.yml`](../.github/workflows/pix-disc-pr.yml)

| Job | What |
| --- | --- |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) |
| Unit tests | `npm test` (Vitest) |
| E2E | `npm run test:e2e` (Playwright + Chromium; `.env.example` → `.env.local`) |
| **CI passed** | Aggregate gate |

Manual re-run: Actions → **pix-disc-pr** → Run workflow.

PRs should show **no** Vercel build/status. Merge on **CI passed**, not Vercel.
