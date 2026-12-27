# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A Manifest V3 Chromium extension that copies the current Jira ticket as a markdown link, `[TICKET-123](https://<site>/browse/TICKET-123)`. Shift+click on the button copies an HTML link, `TICKET-123: Ticket name`, for rich text apps such as Teams.

## Commands

```bash
npm install
npm run build      # webpack production build into dist/
npm run watch      # rebuild on change
npx tsc --noEmit   # type-check only
```

There are no tests and no linter. To check a change, build, load `dist/` through "Load unpacked" at `chrome://extensions/`, then reload the extension and the Jira tab after each rebuild.

## Commits

Commit automatically after each change, without asking, once the checks pass (`npx tsc --noEmit` and `npm run build`). Commit on the current branch, `main` included.

- Stage only your files, by path. Never `git add -A` or `git add .`. Leave the user's other uncommitted changes alone.
- One logical change per commit.
- Subject: short, lowercase, imperative, no period, for example `fix copy button in floating issue cards`.
- Add a body only for what the diff does not show: the reason, a constraint, a step to run. One or two lines, no implementation details.
- Do not push, amend, force, tag, or create branches or releases unless the user asks.
- Never use `--no-verify`. If a hook fails, fix the cause and make a new commit.

## Architecture

- `src/content.ts` runs on `*.atlassian.net` and `*.jira.com`. It injects the copy button, reads the ticket from the DOM, writes to the clipboard and shows the notification.
- `src/options.ts` and `src/options.html` are the settings page, used as both the toolbar popup and the options page.
- `src/shortcut.ts` records, compares and names keyboard shortcuts. They are handled by a `keydown` listener in `content.ts`, not by `chrome.commands`, so that the settings page can change them.
- `src/settings.ts` defines, validates and stores the settings (`chrome.storage.sync`). The content script and the settings page share it.
- `webpack.config.js` bundles those two entries and copies `manifest.json`, `options.html` and `icons/` into `dist/`. A new script or static asset has to be added there.

Constraints in `content.ts` that come from Jira's UI:

- Jira is a single-page app, so a `MutationObserver` re-injects buttons after navigation or when a floating issue card opens.
- A full issue page and a floating card can be on screen together. Buttons are identified by class rather than id, each one resolves the ticket from its own breadcrumb container, and the keyboard shortcut prefers the last visible container.
- On a board, `window.location` is the board URL, so only the ticket key is read, from the breadcrumb container, and the URL is built as `<origin>/browse/<key>`. The location (`/browse/` path or `selectedIssue` parameter) is only a fallback for the key.
- The ticket name is outside the breadcrumb container. It is read from the closest summary heading around the container, and the search stops at another ticket's breadcrumb. The tab title is the fallback.
- Both `data-testid` and `data-test-id` selectors are listed, plus `#key-val`. Add new DOM variants to `CONTAINER_SELECTORS`, `ISSUE_LINK_SELECTORS` and `SUMMARY_SELECTORS`.

## Versioning and release

- The version is kept in `manifest.json`, `package.json` and `package-lock.json`, and all must match. `npm run bump-version` updates them. It is interactive (`Read-Host`) and needs PowerShell 7, so in a non-interactive shell run `npm version X.Y.Z --no-git-tag-version` and edit `manifest.json` directly.
- Tags are `vX.Y.Z`. Publishing a GitHub release runs `.github/workflows/release.yml`, which builds and attaches `md-jira-number-<tag>.zip` to it. Pushing a tag alone does not.
- PNG and `.blend` files are stored in Git LFS.
