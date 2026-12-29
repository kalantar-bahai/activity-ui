# activity-ui

Shared activity screens for the nucleus-assistant and tutor-tracker apps: starting an activity, the roster's add and
remove, the person search and the create-person form. Both apps show the same screens. Each app hosts them in its own
pages and calls cluster-notebook through its own server routes.

The package is TypeScript and React source with no build step. It holds the create steps (`CreateFlow`), the step
screen (`FlowScreen`), the roster (`RosterPeople`, `AddPersonScreen`), the person search (`PersonSearch`,
`ActivityPersonSearch`), and the logic beneath them: the activity words, the change body and its check, the roster
lines, and the changes still waiting for SRP drawn on an activity (`shownActivity`; a waiting add's "−" cancels it,
`rosterRemoveChange`), and a confirmed delete section (`DeleteZone`). The create-person form follows (see the issues).

## Using it in an app

1. Add it as a git dependency pinned to a tag:

   ```json
   "@kalantar-bahai/activity-ui": "github:kalantar-bahai/activity-ui#v0.1.0"
   ```

2. Let Next compile it, in `next.config.ts`:

   ```ts
   transpilePackages: ['@kalantar-bahai/activity-ui'],
   ```

3. Tailwind 4 doesn't scan `node_modules`. Add this line to the CSS file that imports Tailwind, with the path written
   from that file to the app's `node_modules`:

   ```css
   @source "../../node_modules/@kalantar-bahai/activity-ui/src";
   ```

4. Implement the `ActivityClient` interface against the app's own server routes, and pass it to the screens.

## What comes from the app

- **Server calls:** an `ActivityClient`, which the app implements against its own routes. The package never fetches
  by itself.
- **App chrome and app text,** through slots: `Screen` (the header and card of a step), `PersonName` (a name as the
  app shows it, with its SRP dot), `PersonLine` (a search result), and `AddNew` (the add-person form, until it moves
  here). Headings outside the steps stay the app's. An app using next-intl keeps its own messages.
- **Who may do what:** only cluster-notebook's flags (for example `changeKinds`, `canRemove`, `activityCreateTypes`).
  A screen never branches on which app shows it.

The activity words (tutor, teacher, animator; participant, junior youth, child) live in the package, so both apps use
the same ones.

## Versions

Releases are semver tags (`vX.Y.Z`). A change merges here, gets a tag, and each app moves with a one-line bump PR
when it is ready. A change to `ActivityClient` or a slot that an app must follow is a major version.

## Development

```bash
npm ci
npm test
npx tsc --noEmit
npx eslint .
pre-commit install   # once per clone
```

See [CONTRIBUTING.md](CONTRIBUTING.md).
