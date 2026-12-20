# Post-publish check plan

Source: production-readiness audit item `smoke-plan` (nothing said what to check right after publishing).

## Intent and acceptance criteria

- One short, provider-independent manual plan in `docs/post-publish-check.md` that a non-developer can follow on a published address.
- Covers: HTTPS and same-host requests, console errors, hash deep links and reload, the not-found page, the main journey (publish, save, apply, employer decision), the CV PDF, export/reset/import, the baseline CSV, a 375 px width, keyboard use and the privacy page.
- Has pass/fail expectations, a result record, a rule for announcing or rolling back, and its limits.

## Decisions and limits

- Steps derive from the existing Playwright journeys (`prototype.spec.ts` main journey, hash deep links, import/reset), so they are known to work against a local preview.
- Hosting and the rollback procedure are undecided; the plan names the dependency instead of inventing provider steps.
- The plan has never been run against a published address. It is documentation only, so no behavior changed: FEATURES.md was reviewed and needs no update.

## Verification

- `npm run format:check` passes for the new files. Route names, slugs, file paths and UI labels were checked against the source and e2e tests; no live run.
