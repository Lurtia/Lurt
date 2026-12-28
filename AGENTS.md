# Lurt

React UI library. Work happens on the `dev` branch.

Before building anything, read `docs/design/README.md` and `docs/design/rules.md`. The export in `docs/design` is the source of truth for sizes, spacing, tokens and states; do not guess them from screenshots. `docs/contributing.md` says how a component is laid out, `docs/quality.md` when it is done and how to test it; `pnpm check` must pass.

## Browser tests
While working, run only what you changed, in Chromium: `pnpm e2e:changed`. Run everything in the three browsers once, before a merge: `pnpm e2e:all`. Browsers run headless. Details: `docs/quality.md`, "Which browser tests, when".

## Stack
React 19, TypeScript, Tailwind CSS v4, Base UI (behaviour and accessibility), Storybook, tsdown, Vitest with Testing Library, Playwright, axe, pnpm.

## Commits
Split a pull request into several logical commits. Merge with a merge commit, never squash.

Commit messages follow Conventional Commits: the versions and the changelog are made from them (`docs/releasing.md`).

Write commit messages, pull requests and everything in the repository in English. Split commits naturally, never as one big commit. Add no AI attribution: no co-author trailers and no "generated with" lines.
