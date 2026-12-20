# Mini IDE

Mini IDE is a cross-platform desktop code editor built with Electron, React,
TypeScript, Zustand, and Monaco.

Repository: [github.com/AnveshSirra/mini-ide](https://github.com/AnveshSirra/mini-ide)

> **Development status:** The project is being implemented milestone by
> milestone against [SRS.md](./SRS.md). M0 establishes the typed, secure
> foundation and preserves opening a folder, browsing files, editing tabs, and
> saving. Features assigned to later milestones are not implied to be
> implemented yet.

## Run from source

Requirements: Node.js 22.18+ and npm.

```bash
npm ci
npm run dev
```

## M0 development checks

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npm run test:e2e
```

The Electron Playwright smoke test exercises the actual desktop app and
temporarily creates its own workspace fixture.

## M0 foundation

- Native open-folder dialog and lazy-loaded workspace explorer
- Monaco editing with language detection, tabs, dirty markers, and save
- Strict TypeScript; React UI with Zustand state
- Sandboxed Electron window, context-isolated preload, strict Content Security
  Policy, and Zod-validated workspace-limited IPC
- Vitest service tests, Playwright Electron E2E smoke test, ESLint, Prettier,
  Husky/commitlint, and GitHub Actions CI

## Project layout

```text
src/
  main/       Electron main process and workspace services
  preload/    Typed, context-isolated API bridge
  renderer/   React workbench and Monaco editor
  shared/     IPC schemas and API types
tests/e2e/    Playwright desktop flow
docs/         Decisions, milestone plans, and daily log
```

## Keyboard shortcuts

| Shortcut           | Action               |
| ------------------ | -------------------- |
| `Ctrl+S` / `Cmd+S` | Save the active file |

More shortcuts will be added with the milestones that implement their commands.

## Screenshots

Screenshots will be added as the workbench milestones are completed.

## License

Mini IDE is distributed under the MIT License. See [LICENSE](./LICENSE).
