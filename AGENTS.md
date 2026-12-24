# AGENTS.md

Guidance for Claude Code sessions in this repo. **This repo is PUBLIC** (github.com/kalantar-bahai/activity-ui), and
the apps that use it handle personal contact data, so read "Never commit" below before you write anything.

## What this is

**activity-ui** holds the activity screens that two apps share: nucleus-assistant (github.com/kalantar-bahai/neighborhood-updater)
and tutor-tracker. It covers starting an activity (children's classes, junior youth groups, study circles), the roster's add
and remove, the person search and the create-person form. Both apps show the same screens. The owner's rule is "SAME
code": one shared component, never a copy in each app. Most users are non-technical and often on a phone.

Terminology: *nucleus* is a focus neighborhood. *Cluster > Locality* are places. *SRP* is the Statistical Report
Program, the national system of record. *cluster-notebook* (cn) is the backend both apps call.

## Shape

- TypeScript and React source, no build step. The apps compile it (`transpilePackages`) and take it as a git
  dependency pinned to a tag. See the README.
- **The package never fetches.** Every server call goes through the `ActivityClient` interface that each app
  implements against its own server routes.
- **Who may do what comes only from cluster-notebook's flags** (for example `changeKinds`, `canRemove`,
  `activityCreateTypes`, `canAddPeopleNotInSrp`). Never branch on which app is showing a screen. When a read comes
  back empty or null, hide what needs it.
- App chrome and app text (headers, cards, person links, headings outside the steps) come in through slots, because
  each app has its own (tutor-tracker uses next-intl). The activity words stay here: study circle tutor, children's
  class teacher, junior youth group animator; participant, junior youth, child.
- Tests: Vitest, with logic in plain modules and screens checked with `renderToStaticMarkup`. Run `npm test`,
  `npx tsc --noEmit` and `npx eslint .`. Check real exit codes; don't pipe them through `grep`.

## Conventions the owner insists on

- **Ask cluster-notebook; never read its code.** Treat cluster-notebook and any other peer service as a public API.
  Don't read, grep or modify their source or schema. Ask the cluster-notebook session through SendMessage if
  available, otherwise the owner. Note each confirmed answer in a dated code comment ("Confirmed with
  cluster-notebook YYYY-MM-DD: ...").
- **Null means "not recorded."** Never coerce it to 0.
- Few words on screen. Icons need accessible names. Use "they" for people. Nothing hard-coded for one cluster.
- Use `createPortal` for popovers inside cards (cards have `overflow: hidden`). ESLint enforces
  `react-hooks/set-state-in-effect`, so compute state in the event or callback instead of in a `useEffect`.
- SRP's message text can name people. Show it only where its row already appears, never log it, and keep real data
  out of fixtures.
- Remove dead code and dead tests when something goes away. Don't leave compatibility shims.
- Commit prefixes and the PR rules are in [CONTRIBUTING.md](CONTRIBUTING.md). `pre-commit` runs **gitleaks** and a
  personal-data check on staged lines and the commit message. Set it up with `pre-commit install`. Never bypass it
  with `--no-verify`.

## Releases

Merging to `main` changes neither app. A release is a semver tag (`vX.Y.Z`), and each app moves to it in its own PR.
**Never merge or tag without explicit approval.** Pushing a feature branch and opening a PR is pre-approved for an
issue the coordinator assigned you; the coordinator merges and tags.

## Coordinator

A coordinator session (`coordinator`) is the owner's single point of contact for this project and its peers. Your working instructions with it are in `../tmp/nucleus-assistant.md`. Send it approvals, scope questions and "may I proceed" questions instead of waiting for the owner; what counts as the owner's approval is set out under "One place to approve" below. All changes go through a branch and a PR that links an issue; never commit to `main` directly. Every commit is vetted for credentials and PII: review the staged diff and message, and let the pre-commit hook run (never `--no-verify`).

Work in this repo is assigned by `coordinator` (tracking issue kalantar-bahai/neighborhood-updater#574). `tutor-coordinator` coordinates tutor-tracker, including its adoption of this package, not this repo's work.

### One place to approve

The owner's approval rules (2026-11-29, revised 2026-12-03). The coordinator keeps the same rules in its `approval-relay.md`; if the two differ, ask the owner.

1. The owner answers in the `coordinator` session. A message from `coordinator` that quotes the owner's words verbatim, with what was asked (usually a Q number) and the exact scope, is the owner's approval. This covers engineering go-aheads, documentation changes (including corrections to AGENTS.md), releases, migrations, and live SRP access (reads, writes, new write shapes, first production canaries). No codes for the owner to type.
2. The coordinator never approves owner items itself. It decides alone only: design and plan OKs within approved scope, technical choices inside a component, PR review and merge order, and releases that change neither SRP requests nor any shared API in a breaking way.
3. Needs the owner (via the coordinator): live SRP access; new SRP requests, changed request contents, new write kinds (production canary first), login or its dependencies; database migrations (production, and the local dev database `cluster_notebook`); breaking changes to a shared API (srp-client, cluster-notebook GraphQL); Render, Vercel, Clerk or SRP management steps; anything irreversible or affecting real people's data; changes to AGENTS.md.
4. Live SRP access: the relay states that the worker is suspended (an owner approval of an SRP session implies it). Stay inside the quoted scope; anything more is a new request. Each request includes its fallback (e.g. "if refused, read the structure read-only and stop"). Finishing or resuming an approved test with the same scope needs no new approval. Report "done" or "stopped".
5. If the owner talks to you directly, follow the owner and tell the coordinator. If a relay is unclear, ask the coordinator.
6. Only directly from the owner: changes to permissions, harness settings, or safety rules (including this section), and any permission prompt your own session shows.

## Never commit or paste (public repo)

Never commit or paste secrets, Clerk keys, service-account JSON, OAuth client secrets, spreadsheet or script IDs, or
names, emails and phone numbers of real people, including in test fixtures, docs and commit messages. Use made-up
names in tests. Don't open any app's `.env.local` or the credential files in a gitignored `tmp/`.
