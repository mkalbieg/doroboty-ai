# Operations

How the DoRoboty.ai teaching prototype is published, rolled back and recovered. Hosting is **GitHub Pages**, decided on 2026-12-20. Nothing has been published yet; the first publication needs the one-time setup below.

## Where and for whom

| Item         | Decision                                                                                                                                                         |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hosting      | GitHub Pages, project site of `mkalbieg/doroboty-ai`, address `https://mkalbieg.github.io/doroboty-ai/` (set by GitHub after setup).                             |
| Audience     | AIPH3 course participants and instructors. Role selection is a simulation, so anyone with the link sees all synthetic data.                                      |
| Data         | Synthetic only. All state lives in each visitor's browser (localStorage); there is no server, database, account, payment or secret.                              |
| Outage cost  | Low: a teaching prototype. An outage only stops new visits; saved browsers keep working offline once loaded.                                                     |
| Owner        | Repository owner `mkalbieg` (GitHub). Contact through GitHub issues on the repository.                                                                           |
| Public means | The repository is public, so the published site is public too. Never publish real people, real CVs or instructor material (see `docs/SECURITY.md`, `AGENTS.md`). |

## One-time setup (a person with admin rights, about 5 minutes)

1. Merge the branch that contains `.github/workflows/pages.yml` into `main`.
2. Repository → Settings → Pages → Build and deployment → Source: **GitHub Actions**.
3. Actions → **Publish to GitHub Pages** → Run workflow → `ref` = `main`.
4. When the run is green, open the address shown in the run summary and follow [post-publish-check.md](post-publish-check.md).

Hash routes need no server rewrites, and the build uses relative paths (`base: "./"`), so the project sub-path works as it is.

## Publishing a new version

Run the same workflow with the commit, tag or branch to publish. The workflow only builds and deploys; quality gates run in `ci.yml` on pull requests, so publish only a commit whose CI run is green. Then run the post-publish check.

## Rolling back

There is no separate undo: **publish the earlier version again.**

1. Find the last known-good commit (the previous green run of "Publish to GitHub Pages" shows its commit).
2. Actions → Publish to GitHub Pages → Run workflow → `ref` = that commit SHA.
3. Run steps 1–5 and 10 of the post-publish check on the address.

Roll back when a required step of the post-publish check fails, or when visitors report the recovery screen („Coś poszło nie tak”) on normal journeys. A rollback does not touch visitors' saved data; it only changes the code they load. If the data format changed between versions, an older version may refuse a newer save and show its export/reset recovery message: tell users to export first (Settings → „Eksportuj dane”).

## Recovering after a failure

| Situation                                      | What to do                                                                                                                                                     |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New version broken for everyone                | Roll back (above). Time to recover: one workflow run, a few minutes.                                                                                           |
| GitHub Pages unavailable                       | Nothing to fix on our side; check githubstatus.com. Participants can run locally: `npm ci`, `npm run dev` (Node 24).                                           |
| Repository or Pages setting lost               | Re-do the one-time setup. The code and history live in git; the site is rebuilt from a commit.                                                                 |
| One person sees the recovery screen            | Ask for the code `E-XXXXXXXX` shown on it and the steps taken. They can download the raw save from that screen, then reset in Settings or import a valid file. |
| A visitor's browser data is lost or unreadable | Data is local only and synthetic. Restore from their own export file, or reset the scenario; there is no server copy to restore.                               |

There is no backup to schedule: the only data worth keeping is the code in git and each person's own export file.

## Capacity and cost

Checked against GitHub's documented Pages limits on 2026-12-20: published site up to 1 GB, deployments time out after 10 minutes, soft limits of 100 GB bandwidth per month and (outside custom workflows) 10 builds per hour. The current build is about 16 MB (13 MB are company logos), so a full page load is far below the bandwidth limits for a course-sized audience. GitHub Pages for a public repository is free; there is no per-request cost and nothing that can run up a bill. Pages must not be used for commercial services or sensitive transactions; this prototype is neither. Re-check the limits if the audience grows beyond a course or the assets get much heavier.

## Error visibility

There is no telemetry by design. A crash shows a recovery screen with a content-free code `E-XXXXXXXX`, kept in the visitor's browser (newest 20) and quoted by the visitor when reporting. This is a deliberate decision of the owner (2026-12-20): enough for a teaching prototype. If the audience or the stakes grow, revisit it as a separate task with a privacy review.
