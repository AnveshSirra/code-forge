# Mini IDE roadmap

Prioritized from the must-have requirements and milestone acceptance criteria
in [SRS.md](./SRS.md). Work is delivered in order, and a milestone does not
start until the previous milestone passes its acceptance criteria.

## M0 — Foundation

- [ ] Strict TypeScript with electron-vite, React, Zustand, and Monaco
- [ ] Secure typed preload IPC with Zod validation and workspace-scoped files
- [ ] CI, lint, formatting, unit tests, Playwright Electron smoke test
- [ ] Preserve opening a folder, browsing files, editing tabs, and saving

## M1 — Core editor

- [ ] Resizable/collapsible panels; session restore, autosave, and crash recovery
- [ ] Explorer CRUD, file watching, `.gitignore`, and exclude settings
- [ ] Tabs, command palette, quick open, navigation and workspace search
- [ ] Settings, keybindings, and light/dark/high-contrast themes

## M2 — Terminal

- [ ] xterm.js/node-pty with multiple terminals, lifecycle, and workspace cwd

## M3 — Language intelligence

- [ ] TypeScript/JavaScript, Python, JSON, HTML, and CSS LSP capabilities

## M4 — Git

- [ ] Repository status, staging, commits, branches, remote operations, and diff

## M5 — AI core

- [ ] Secure provider adapters, chat, inline edit, agent tools and approvals
- [ ] Diff review, checkpoints, and revert for agent file changes

## M6 — Agent extras

- [ ] Agent manager, durable artifacts, browser verification, MCP, rules, limits

## M7 — Extensibility

- [ ] Isolated extension host, contribution API, Open VSX and sample extension

## M8 — Release

- [ ] Cross-platform packages, signing-ready CI, updater, checksums and guides
