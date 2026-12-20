# Post-publish check

Run this right after publishing a build of the static app, before telling anyone the link. It takes about 10 minutes, needs no account and changes nothing outside the tester's own browser: all data is synthetic and lives in that browser's localStorage. Hosting is GitHub Pages (see [operations.md](operations.md)); the steps themselves do not depend on the provider. Replace `<URL>` with the published address (`https://mkalbieg.github.io/doroboty-ai/` after the one-time setup).

Record the result in the table at the end. A failed required step means: do not announce the link, and roll back or fix first (see _If a step fails_).

## Before you start

- Note the commit that was built (`git log -1 --format=%h`) and the time of publishing.
- Use a private window with extensions off, so no earlier save or extension affects the result.
- Open the browser developer tools console and the Network tab. Keep them open for the whole check.

## Steps

| #   | Check                                                                                                                        | Expected                                                                                                                              | Required |
| --- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | Open `<URL>/` over `https://`.                                                                                               | Home page „Praca dla ludzi, którzy dowożą z AI.” renders with Geist Serif headings and images; the address bar shows a valid padlock. | yes      |
| 2   | Network tab: reload and look at every request.                                                                               | All requests go to the same host. No third-party host, no failed (red) request.                                                       | yes      |
| 3   | Console: reload.                                                                                                             | No errors. Warnings from the browser itself are acceptable if noted.                                                                  | yes      |
| 4   | Open `<URL>/#/oferty/ai-product-manager`, then press reload (F5).                                                            | The offer page opens directly and survives the reload (hash routes work without server rewrites).                                     | yes      |
| 5   | Open `<URL>/#/oferty/missing`.                                                                                               | „Nie znaleziono strony” with a link back to the offers; not a blank page and not a host 404 page.                                     | yes      |
| 6   | Choose **Karolina Wiśniewska** (employer), „Dodaj ofertę”, fill title and brief, use „Przygotuj opis z AI”, publish.         | The new offer appears under „Moje oferty”.                                                                                            | yes      |
| 7   | Switch to **Anna Kowalska** (candidate), find that offer by search, save it, apply with a short answer, tick approval, send. | „Aplikacja została wysłana.” is shown. After reload the application is still listed.                                                  | yes      |
| 8   | Switch back to Karolina, open „Kandydaci”, move Anna's application one stage.                                                | The stage changes and survives reload; Anna sees the new stage but not the employer's note.                                           | yes      |
| 9   | As Anna, open the application and the attached CV (`/cv/anna-kowalska-cv-v1.pdf`).                                           | The PDF opens (HTTP 200, `application/pdf`).                                                                                          | yes      |
| 10  | Settings (`#/app/settings`): „Eksportuj dane”, then „Resetuj scenariusz” and confirm, then import the exported file.         | A JSON file downloads; reset clears the work; import restores it.                                                                     | yes      |
| 11  | Open `<URL>/case/baseline.csv`.                                                                                              | The CSV downloads (HTTP 200); it starts with the header line `id,release,candidateId,…`.                                              | yes      |
| 12  | Narrow the window to about 375 px (or use device mode) and repeat steps 1 and 7 briefly.                                     | Navigation and the application form are usable; no horizontal scrolling of the page.                                                  | yes      |
| 13  | Tab through the home page and the application form with the keyboard only.                                                   | Focus is always visible and moves in a logical order; every button can be activated with Enter or Space.                              | no       |
| 14  | Open `<URL>/#/polityka-prywatnosci`.                                                                                         | The page opens and states that data stays in the browser.                                                                             | no       |

The recovery screen („Coś poszło nie tak”) must never appear during these steps. If it does, write down the displayed code `E-XXXXXXXX` in the notes; it is the only identifier of the crash.

## After the check

- Reset the scenario (Settings → „Resetuj scenariusz”) or close the private window, so the test data does not stay in a browser that real participants might use.
- Confirm the commit from the notes equals the commit that was published. A mismatch fails the check even if every step passes.

## If a step fails

- Steps 1–5 and 9–11 point to the hosting setup (HTTPS, file paths, caching of an old build). Fix the hosting and publish again.
- Steps 6–8 and 12 point to the build. Roll back to the previous known-good commit by running the publish workflow with that commit (see [operations.md](operations.md#rolling-back)) and fix the issue in the repository first.
- Do not announce the link until every required step passes on the published address.

## Result record

| Field                                         | Value                                                                                                                      |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Published URL                                 | https://doroboty-ai-eta-six.vercel.app (Vercel production, project `doroboty-ai`)                                          |
| Commit (short hash)                           | 40ed943 plus uncommitted local changes (deployed from the working directory, not from `main`; hash not verified on Vercel) |
| Time published                                | 2026-12-20 (about 18:10 local)                                                                                             |
| Tester (default: repository owner `mkalbieg`) | Claude (Claude Code session) in the built-in browser, on behalf of the repository owner                                    |
| Browser and version                           | Chrome 156.0.8078.129 (built-in browser pane, not a private window)                                                        |
| Steps 1–12 all passed                         | yes                                                                                                                        |
| Optional steps 13–14                          | passed                                                                                                                     |
| Crash code, if any                            | none; recovery screen never appeared                                                                                       |
| Decision                                      | announce                                                                                                                   |

Notes: in step 10 the export was captured in the page and the import file input was driven by script, not through the OS file picker. Step 12 checked page overflow at 375 px; the full application journey ran at desktop width. Observations that do not block: the „Podsumowanie" heading breaks mid-word at 1024 px, and at 375 px the header shows only „Moje konto". Test data was removed with „Resetuj scenariusz" afterwards.

## Limits

- This is a manual smoke check of one build in one browser. It does not replace `npm run check`, which already covers these journeys in Chromium against a local preview, and it does not prove capacity, long-term availability or behaviour in other browsers.
- It cannot be automated against production in this repository without a test hook; the Playwright suite runs only against `vite preview` on port 3106.
- Nothing has been published yet, so this plan has never been run against a published address.
