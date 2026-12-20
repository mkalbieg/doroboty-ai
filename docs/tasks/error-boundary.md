# Error boundary with data recovery

Source: production-readiness audit finding `observability-preparation` (no way to learn about or recover from a render crash).

## Intent

A render error anywhere in the app must not leave a blank page. The user sees a Polish recovery screen, can retry, reload, and download the raw browser save before any reset.

## Acceptance criteria

- A render error shows heading „Coś poszło nie tak” in a `role="alert"` region; focus moves to the heading.
- Actions: „Spróbuj ponownie” (re-renders the app), „Odśwież stronę”, and „Pobierz zapis z przeglądarki” (only when a save exists; raw bytes, no parsing, so a corrupted save can still be downloaded).
- Nothing is logged to the console or transmitted. A separate local register (`doroboty.errors.v1`, newest 20) keeps only a content-free entry: code `E-XXXXXXXX` (hash of error type and component names), error type, route path without query, time. Error message and stack text are never stored (they can contain private free text, AGENTS.md).
- The code is shown on the recovery screen (to quote in a report) with the five latest entries in a disclosure. The register is not part of the scenario export and is not touched by reset/import.
- Saved data is not modified by showing the screen.
- Poster People recipes (`prototype-section`, `prototype-panel`, Button variants); keyboard operable; desktop and mobile widths.

## Decisions and limits

- One boundary around `App` in `src/main.tsx`, so it also covers the router and store providers. The fallback therefore uses no router links and no store context.
- React boundaries do not catch event-handler, async or `localStorage` errors outside render. Those are already handled in the store (`setIssue`/`setError`).
- No remote error reporting (no network, no secrets, synthetic data only). The register helps one person identify a failure; it does not reach the maintainers unless the person reports the code.
- The same code means the same error type and component chain (build-specific names when minified), not the same cause.
- Wording is a proposal.

## Implementation

- `src/components/error-boundary.tsx` (class boundary and recovery screen), `src/features/prototype/error-recovery.ts` (`readBrowserBackup`, `buildEntry`, `recordError`, `readErrorLog`), test `error-recovery.test.ts`; privacy note in `PrivacyPage` (settings.tsx).
- FEATURES.md: SYS-12.

## Verification

See the section appended after the checks were run.

### Verification (actually run, Windows, Node 26.15.1 — the project asks for 24)

- `format:check`, `lint`, `typecheck`, `build`, `verify:packet`: passed. `npm test`: 7 files, 44 tests passed (4 new for `readBrowserBackup`).
- Browser (Vite dev server, narrow pane about 364 px): a render error forced in `JobsPage` showed the recovery screen with `role="alert"`, focus on the heading and all three buttons. The download produced `doroboty-zapis-przegladarki.json` byte-identical to the stored save. „Spróbuj ponownie” restored the offers page.
- Not run: `design-system:check` (kit step requires Node 24), Playwright journeys (Chromium not installed), no automated browser test for the boundary, desktop width, keyboard-only pass, print.

### Verification of the error code register (Node 24.24.0)

- `format:check`, `design-system:check`, `lint`, `typecheck`, `build`, `verify:packet`: passed. `npm test`: 7 files, 50 tests passed (10 in `error-recovery.test.ts`, including: message and query never stored, odd error names replaced, newest-20 limit, corrupt or foreign data ignored, full or missing storage never throws).
- Browser (Vite dev server, narrow pane): a forced `TypeError` whose message held a fake name and phone number, on `#/oferty?q=tajne`, stored exactly `{code: "E-13E77F64", kind: "TypeError", view: "/oferty", at}`. The screen showed the code and the disclosure with recent codes; neither the page text nor the register contained the message or the query. The test entry was removed afterwards.
- Not run: Playwright journeys (Chromium not installed), an automated browser test for the boundary, desktop width, keyboard-only pass.
