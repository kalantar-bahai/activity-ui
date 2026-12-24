# Contributing

This repository is public, and the apps that use it handle personal contact data. Never commit secrets, IDs of
private documents, or real names, addresses, emails or phone numbers. Use made-up examples (example.com, 555 numbers).

## Setup

```bash
npm ci
npm test
```

Run `pre-commit install` once per clone: it adds the commit and commit-message checks (gitleaks and a personal-data
check). Never bypass them with `--no-verify`.

## Changes

1. Every change has an issue, a branch and a pull request into `main`. Never commit to `main`.
2. Before opening the PR: `npm test`, `npx tsc --noEmit` and `npx eslint .`.
3. Commit prefixes: `feat`, `fix`, `chore`, `docs`, `perf`, `style`, `copy`. Say why in the body.
4. In the PR, link the issue, describe what changes for the apps (new exports, a changed `ActivityClient` or slot),
   and say whether it needs a major version.
5. A release is a tag. The apps move to it in their own PRs.
