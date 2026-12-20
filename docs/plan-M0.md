# M0 Foundation plan

- [x] Read the complete repository-root SRS and `DAILY_WORKFLOW.md`.
- [x] Confirm the prototype's initial commit, MIT license, `.gitignore`, and GitHub fallback instructions.
- [x] Create and work on `feat/m0-foundation`.
- [x] Preserve the provided SRS and workflow as repository-owned project inputs.
- [x] Migrate Electron main, preload, and renderer into strict TypeScript under `src/main`, `src/preload`, `src/renderer`, and `src/shared`.
- [x] Set up electron-vite, React, Zustand, and Monaco while preserving open folder/tree, tabs, editing, and save.
- [x] Harden Electron with sandboxing, CSP, blocked navigation, external-link handling, Zod-validated IPC, and workspace-scoped file access.
- [x] Configure ESLint, Prettier, Vitest with 70% coverage thresholds, Playwright, Husky/commitlint, and GitHub Actions CI.
- [x] Add main-service unit tests and core workflow Electron Playwright E2E coverage.
- [x] Pass install, build, lint, typecheck, unit tests, E2E tests, and an `npm run dev` launch.
- [x] Update README, Git setup, and daily log; prepare the verified M0 foundation commit.
- [ ] Push `feat/m0-foundation` and verify hosted CI and `main` branch protection before starting M1.

Local verification: strict typecheck, ESLint, Prettier, 95% service line coverage
(89% branches), clean npm audit, production build, and desktop open/edit/save
E2E all passed. `npm run dev` served the renderer on localhost:5173. GitHub CI
and branch protection are not verifiable until the branch is pushed and a PR
is opened. The feature branch has not yet been pushed.
