# Two tabs at once and saves from the earlier release

Source: production-readiness audit items `concurrent-writes` and `migrations`.

## Intent and acceptance criteria

- Two tabs of the same browser no longer overwrite each other silently: a valid newer save written by another tab (`storage` event for `doroboty.prototype.v1`) replaces this tab's state, and a notice says so. Invalid, oversized or removed data is ignored; a tab holding an unreadable original save (blocked) never adopts anything.
- A save written by the previous release (commit `81682a8`) still loads in this one, without the recovery/blocked state, and survives save and load.

## Decisions and limits

- Last write wins across tabs, as before for the data itself; the change is that each tab now starts from the latest save before its next write. An unsaved form field in a tab is kept by React; only the scenario state is replaced.
- The storage key stays `v1`: new model fields are optional, so no migration step is needed. A future breaking change must bump the key or add a migration; this test fixture will show the break.
- The fixture `src/features/prototype/fixtures/legacy-save-81682a8.json` was produced by running the old model (scratch worktree of that commit, removed afterwards) and holds synthetic data only.

## Implementation

- `adoptExternalState` in `storage.ts`; listener and `notice` in `store.tsx`; notice rendered in `shell.tsx`; tests in `storage.test.ts`; e2e „a change made in another tab is adopted instead of being overwritten”.
- FEATURES.md: SYS-10 updated.

## Verification

See the section appended after the checks.

### Verification (actually run, Windows, Node 24.24.0, Playwright Chromium)

- `npm run check` (format, design-system, lint, typecheck, unit tests, packet, build, e2e): exit 0. Unit tests 55 (5 new: adopting another tab's save, ignoring bad data, legacy save loads/keeps application and draft/round-trips). Playwright 39 tests, including the new two-tab test.
- Not run: a manual keyboard pass of the notice, desktop-width screenshot of it, and an old save with an in-progress form in the stale tab.
