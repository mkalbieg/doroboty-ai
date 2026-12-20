# Hosting, rollback and recovery

Source: production-readiness audit items `environment`, `rollback`, `recovery-plan`, `capacity`, `incident-owner`, `smoke-plan` (tester and rollback rule) and `observability-preparation` (decision).

## Decisions (owner, 2026-12-20)

- Hosting: GitHub Pages. Owner and incident contact: repository owner `mkalbieg`. The local error code register is sufficient for this prototype.

## Acceptance criteria

- `docs/operations.md` states where, for whom and with what data the app runs; the one-time setup; publishing; rollback; recovery cases; capacity and cost checked against GitHub's published limits; the error visibility decision.
- A manual-only workflow can publish any commit or tag, which is also the rollback.
- The post-publish check names the tester and points to the rollback.

## Limits

- The workflow and the setup were never run: Pages is not enabled yet and the branch is not merged or pushed. They are therefore documentation and configuration, not verified deployment.
- The repository is public, so a published site is public. A private repository would need a paid plan for Pages.
- The workflow does not verify that CI was green for the chosen commit; the operations doc asks the publisher to check.
- FEATURES.md: SYS-13 added.

## Verification

See the section appended after the checks.

### Verification

- `npm run check`: exit 0 (formatting covers the new documents and workflow). The workflow YAML was only checked by Prettier and by comparing action versions with the latest releases on GitHub (configure-pages v6, upload-pages-artifact v5, deploy-pages v5, 2026-12-20); it has not run. GitHub's documented limits were read on the same day.
