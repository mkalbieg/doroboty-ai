# Work example (Przykład pracy z AI, formerly „Karta wkładu”)

The user-facing name is „Przykład pracy z AI” on both sides (the recommended option; an interim „Opis projektu” was replaced at the user's request). Code identifiers still say `contribution` and the file is still named `contribution-card.md`.

## Intent

Candidates may add five structured answers about their own contribution to an application. The employer reads them before deciding on an interview, rates them on three criteria without seeing the Match Score, and the prototype counts what the experiment needs to measure.

Hypothesis: if the employer sees answers about contribution, decisions, checking the agent's work and mistakes, they invite more people who later get „idziemy dalej” than from the free-text answer alone.

## Acceptance criteria

- Candidate: five optional answers (empty or 20–1200 characters) on the application form; draft saves partial text; submit is blocked by a too short answer and focuses it; empty work example changes nothing in stored data.
- Employer: sees the work example with explicit „brak odpowiedzi”; rates own contribution, verification and honesty about the mistake on a 1–3 scale plus „believes the description”; the rating is saved once, only before an invitation, and only for work examples with at least one answer.
- Blindness: Match Score and the text summary are hidden for an application with an unrated work example (detail and list) and appear after the review is saved. Applications without one behave as before.
- Measurement (`/#/app/pomiar`): share of applications with answers, comparison of the „idziemy dalej” rate for invited candidates rated ≥7 vs <7 (agreement is shown beside it with its „always no” baseline), „idziemy dalej” among invited vs the 30% baseline, belief in the description; n shown, „Mała próba” below 10.
- Version-1 saves and imports stay valid (new fields optional). Poster People anatomy, keyboard operation, desktop and mobile widths.

## Decisions and assumptions (to confirm)

- Questions: the five from the brief (own work vs agent; decision and why; how the agent's work was checked; own mistake and how it was noticed; what to do differently). Wording is a proposal.
- Rating scale labels 1 „brak dowodu”, 2 „częściowo”, 3 „konkretnie” are a proposal.
- Main accuracy measure compares the rate of „idziemy dalej” between invited candidates rated ≥7 of 9 and <7. Plain agreement is kept as secondary because, at a 30% base rate, always guessing „no” already scores about 70%. The threshold is **not validated**; change `PREDICTS_CONTINUE_FROM` in `measurement.ts` if the team agrees another one. Only invited candidates have an outcome, so this cannot show what happened to those not invited.
- A criterion whose candidate answer is empty is fixed at 1 (own ← question 1, verification ← question 3, honesty ← question 4), so a missing answer is distinguishable from a weak one. Questions 2 and 5 are not scored; they are context and effort to ask the recruiter about in the test.
- „Idziemy dalej” = stage `continued` or `hired` after `first_conversation_held`. A rejection before the conversation is not counted in that denominator.
- The "one role, one employer" design is a usage rule, not enforced: the page filters by role but works for any employer persona.
- No speech recognition: dictation is the device's own (privacy, no network).
- The comparison with earlier recruitments is the 30% baseline from the brief; no historical per-role data is stored.

## Implementation

- Model: `contribution` and `review` optional on applications, `contribution` optional on drafts, actions `submit`/`draft` extended and new `review` in `src/features/prototype/model.ts`; `reviewable`, `scoreHidden`.
- Measurement: pure `measure()` in `measurement.ts`.
- UI: `contribution-card.tsx` (fields, read-only view, review form), `measurement-page.tsx`, `contribution.css`; wired in `workspace.tsx`, `application-record.tsx`, `recruiting-application.tsx`, `app.tsx`, `shell.tsx`.
- Sample data: `measurement-sample.ts` builds 24 synthetic applications in memory behind a toggle on the measurement page. They are deliberately not seeded into the scenario (that would need extra candidate personas and change lists, exports and existing journeys). The set is designed so that plain agreement (60%) equals the „always no” baseline (60%) while the group comparison is 50% vs 25%; it demonstrates the page, not an effect.
- FEATURES.md: CAN-19, EMP-11, EMP-12.

## Verification (actually run, Windows, Node 24.22.3)

- `npx tsc --noEmit`, `npx eslint --max-warnings=0 .`, `npm run build`: passed.
- `npx vitest run`: 38 unit tests passed, including new model and measurement tests.
- Playwright: Chromium bundled with Playwright is not provisioned here, so the full e2e suite (38 tests, four new in `tests/e2e/contribution-card.spec.ts`) was run with the installed Microsoft Edge (`channel: "msedge"`, temporary config outside the repo). All passed. This is not the CI browser.
- Existing e2e tests changed on purpose: the legacy-draft journeys now expect six text fields and a longer Tab order (answer → five work-example fields → approval → actions).
- axe on the application form, employer detail and measurement page at 1440 and 390 px: form clean; measurement `heading-order` fixed afterwards; a `region` finding on employer pages comes from the existing workspace shell and was not investigated further. No horizontal overflow at either width.
- Not done: `./scripts/verify` as a whole, `npm run design-system:check`, side-by-side comparison with the kit on port 8952, testing with a real recruiter or candidate.
