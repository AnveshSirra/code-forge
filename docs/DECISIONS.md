# Implementation decisions

## M0 foundation

- The complete SRS and daily workflow are now present in the repository root;
  treat these checked-in files as authoritative for implementation and
  maintenance.
- Keep all OS and filesystem operations in Electron's main process. The
  renderer receives a small context-isolated API; every request is validated
  with shared Zod schemas.
- A selected folder becomes the sole filesystem trust boundary for M0. The
  main process records the folder returned by the native picker and rejects
  file operations outside it. Multi-root workspaces remain deferred as
  specified by the SRS.
- Use electron-vite's standard main, preload, and renderer builds with strict
  TypeScript project configurations. React owns view state, Zustand holds
  workspace/editor state, and Monaco remains the editor engine.
- Unit tests use Vitest. Playwright's Electron support exercises the desktop
  application directly; CI runs the smoke flow under Xvfb on Ubuntu.
- M0 CI validates install, lint, typecheck, unit tests, and the Electron
  Playwright smoke test. Packaging, terminal PTY, and later milestone
  capabilities remain out of M0.
- The GitHub CLI is not installed in this environment. Use the repository URL
  supplied by the owner (`https://github.com/AnveshSirra/mini-ide`) as origin;
  do not request credentials in chat. Branch protection and PR creation must be
  completed through GitHub if CLI/API authentication is unavailable.
