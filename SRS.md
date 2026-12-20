# Mini IDE: Software Requirements Specification (SRS)

Version 1.0. Modeled on the public behavior of VS Code (Code - OSS, MIT licensed) and Google Antigravity (agent-first IDE). This is an original specification, not a copy of either product's internal documents.

## 1. Introduction

### 1.1 Purpose
Define the requirements for Mini IDE: a cross-platform desktop code editor with the core workflow of VS Code and an agent-first AI layer inspired by Antigravity.

### 1.2 Scope
Mini IDE lets a developer open a folder, edit files, use a terminal, get language intelligence, use Git, extend the editor, and delegate tasks to AI agents that can read, edit, run and verify code. It ships as installers for Windows, macOS and Linux, with automatic updates. An optional web build is a stretch goal.

### 1.3 Definitions
- **LSP**: Language Server Protocol. **DAP**: Debug Adapter Protocol. **MCP**: Model Context Protocol.
- **Agent**: an AI loop that plans, calls tools (read/write files, run commands, browse) and reports results.
- **Artifact**: a durable output of an agent run (plan, task list, diff, screenshot, test report).

### 1.4 References
Code - OSS source (github.com/microsoft/vscode), Monaco Editor docs, LSP and DAP specifications, Electron docs, electron-builder docs.

## 2. Overall description

### 2.1 Users
Students and professional developers who want a fast local editor with an AI agent they control.

### 2.2 Environment
Electron desktop app (Node.js main process, Chromium renderer). Windows 10+, macOS 12+, Ubuntu 22.04+.

### 2.3 Constraints
- TypeScript everywhere. Renderer has `contextIsolation: true` and `nodeIntegration: false`.
- No user data leaves the machine except calls to the AI provider the user configures.
- Third-party code must use permissive licenses (MIT, Apache-2.0, BSD).

## 3. Architecture

```
Main process (Node)        Renderer (React + Monaco)       Utility processes
- window and menu          - workbench layout              - extension host
- fs, git, ripgrep, pty    - editor, explorer, panels      - language servers
- settings, keychain       - agent manager UI              - debug adapters
- updater, IPC router      - command palette               - MCP servers
```
All renderer access to the system goes through a typed `preload.ts` API. Every IPC channel validates its arguments.

## 4. Functional requirements

Priority: **M** must, **S** should, **C** could.

### 4.1 Workbench and editor
| ID | Requirement | Pri |
|---|---|---|
| FR-1 | Activity bar, sidebar, editor area, bottom panel, status bar; resizable and collapsible | M |
| FR-2 | Open folder, recent folders, restore last session (open tabs, layout, cursor positions) | M |
| FR-3 | Monaco editor with syntax highlighting, multi-cursor, minimap, folding, bracket matching | M |
| FR-4 | Tabs: reorder by drag, pin, preview tab, dirty marker, close others/all, reopen closed | M |
| FR-5 | Split editors (horizontal and vertical), up to 4 groups | S |
| FR-6 | Save, save all, auto-save (off, afterDelay, onFocusChange), dirty-close confirmation | M |
| FR-7 | Breadcrumbs, go to line (Ctrl+G), go to symbol (Ctrl+Shift+O) | S |
| FR-8 | Image, binary and large-file (over 5 MB) handling without freezing | S |
| FR-9 | Diff editor for any two files or file vs. disk | S |
| FR-10 | Welcome tab with recent projects and key shortcuts | C |

### 4.2 Explorer and files
| ID | Requirement | Pri |
|---|---|---|
| FR-11 | Tree with lazy loading, file icons, new file/folder, rename, delete (to trash), duplicate | M |
| FR-12 | Drag and drop move, copy/paste, reveal in OS file manager | S |
| FR-13 | File watching (chokidar); external changes reload clean tabs and warn on dirty ones | M |
| FR-14 | Respect `.gitignore` and a `files.exclude` setting | M |
| FR-15 | Multi-root workspaces via a `.mini-workspace` file | C |

### 4.3 Navigation and search
| ID | Requirement | Pri |
|---|---|---|
| FR-16 | Command palette (Ctrl+Shift+P) with fuzzy search over all commands | M |
| FR-17 | Quick open (Ctrl+P) for files, with fuzzy match and recent-first ranking | M |
| FR-18 | Find/replace in file (Monaco) and find in files via bundled ripgrep (regex, case, whole word, include/exclude globs) | M |
| FR-19 | Search results panel with grouped matches, click to open at line, replace all with preview | S |

### 4.4 Terminal
| ID | Requirement | Pri |
|---|---|---|
| FR-20 | Integrated terminal using xterm.js and node-pty; default shell auto-detected | M |
| FR-21 | Multiple terminals, tabs, split, rename, kill, clear | M |
| FR-22 | Links in output (URLs, `file:line:col`) are clickable | S |
| FR-23 | Terminal inherits workspace folder as cwd and optional env settings | M |

### 4.5 Language intelligence
| ID | Requirement | Pri |
|---|---|---|
| FR-24 | LSP client; spawn one server per language per workspace | M |
| FR-25 | Bundled/auto-installed servers: TypeScript/JavaScript, Python (pyright), JSON, HTML, CSS | M |
| FR-26 | Completions, hover, signature help, go to definition, find references, rename symbol, diagnostics (squiggles and Problems panel), format document, code actions | M |
| FR-27 | Additional servers for Go, Rust, C/C++ configurable by the user | C |

### 4.6 Source control
| ID | Requirement | Pri |
|---|---|---|
| FR-28 | Git panel: status, stage/unstage, discard, commit, amend | M |
| FR-29 | Branch list, create, switch; pull, push, fetch with progress | M |
| FR-30 | Gutter change indicators; inline diff view; file history | S |
| FR-31 | Merge conflict helper (accept current/incoming/both) | C |

### 4.7 Debugging
| ID | Requirement | Pri |
|---|---|---|
| FR-32 | DAP client with breakpoints, step over/into/out, continue, call stack, variables, watch, debug console | S |
| FR-33 | `launch.json`-style configurations; adapters for Node.js and Python (debugpy) | S |

### 4.8 Settings, themes, keybindings
| ID | Requirement | Pri |
|---|---|---|
| FR-34 | Settings as JSON with a searchable settings UI; user and workspace scope | M |
| FR-35 | Light, dark and high-contrast themes; user-installable theme files | M |
| FR-36 | Keybindings editor with conflict detection; import of VS Code keybindings JSON | S |
| FR-37 | Font, tab size, word wrap, ruler, whitespace rendering settings | M |

### 4.9 Extensions
| ID | Requirement | Pri |
|---|---|---|
| FR-38 | Extension host in a separate process; crash does not affect the editor | S |
| FR-39 | Extension manifest (`package.json` style) with contributes: commands, themes, snippets, languages, views | S |
| FR-40 | Extensions panel: browse, install, disable, uninstall from Open VSX or a local `.vsix` | C |
| FR-41 | Subset of the VS Code extension API (`commands`, `window`, `workspace`, `languages`) | C |

### 4.10 AI agent layer (Antigravity-inspired)
| ID | Requirement | Pri |
|---|---|---|
| FR-42 | Provider-agnostic AI client: Anthropic, OpenAI, Google Gemini, and local Ollama. User enters API key; keys stored with Electron `safeStorage` (OS keychain), never in plain settings | M |
| FR-43 | Chat panel with streaming responses, markdown and code blocks, "apply to file", and `@file`, `@folder`, `@selection` context mentions | M |
| FR-44 | Inline completions (ghost text) with debounce, cancel on keystroke, accept with Tab | S |
| FR-45 | Inline edit (Ctrl+K): describe a change to selected code, preview as diff, accept or reject | M |
| FR-46 | Agent mode: the model runs a plan-act-observe loop using tools: `read_file`, `write_file`, `list_dir`, `search`, `run_command`, `git_diff` | M |
| FR-47 | Permission model: each tool call is allow-once, allow-always-for-workspace, or deny; destructive commands always ask; configurable allow/deny command lists | M |
| FR-48 | Every agent file change is shown as a reviewable diff before or after apply, with one-click revert (checkpoint per run) | M |
| FR-49 | Agent Manager view: start several agents in parallel, each with status (planning, running, waiting for approval, done, failed), live log and cancel | S |
| FR-50 | Artifacts per run: plan, task checklist, diffs, command output and test results, stored under `.mini-ide/runs/<id>/` | S |
| FR-51 | Built-in browser panel (Electron WebContentsView): preview the dev server, the agent can open a URL, click, read the page and take screenshots to verify UI work | S |
| FR-52 | MCP client: configure MCP servers in settings and expose their tools to the agent | S |
| FR-53 | Project rules file (`.mini-ide/rules.md`) automatically added to the agent context | S |
| FR-54 | Token and cost counter per run; hard limits on steps and spend | S |

### 4.11 Updates and telemetry
| ID | Requirement | Pri |
|---|---|---|
| FR-55 | Auto-update through electron-updater from GitHub Releases | M |
| FR-56 | Telemetry off by default; opt-in crash reports only | M |

## 5. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-1 | Cold start to interactive editor under 3 s on a mid-range laptop |
| NFR-2 | Typing latency under 16 ms in files up to 1 MB |
| NFR-3 | Idle memory under 400 MB with one folder open |
| NFR-4 | Folders with 50,000 files remain responsive (lazy tree, ripgrep search under 2 s) |
| NFR-5 | Accessibility: full keyboard navigation, visible focus, screen-reader labels, WCAG AA contrast |
| NFR-6 | Crash safety: unsaved buffers are backed up every 5 s and recovered on restart |
| NFR-7 | Internationalization-ready strings (English first) |
| NFR-8 | Minimum 70% unit-test coverage on `main/` services; E2E tests for the core flows |

## 6. Security requirements
- Electron hardening: `contextIsolation`, `sandbox: true` where possible, no `remote`, strict CSP, block navigation to external URLs, open external links in the OS browser.
- Validate all IPC arguments; restrict file access to the open workspace unless the user picks a path.
- Agent commands run in the workspace cwd, with a timeout and output cap; no network or file access beyond the workspace without approval.
- Treat all file contents, web pages and tool output as untrusted data. Instructions found in them must not be executed without user approval (prompt-injection defense).
- API keys only in the OS keychain. Never log keys or full prompts by default.
- Code-sign installers; publish SHA-256 checksums.

## 7. Technology stack
| Area | Choice |
|---|---|
| Shell | Electron (latest stable) |
| Language | TypeScript (strict) |
| Build | Vite + electron-vite |
| UI | React, Zustand, CSS variables for themes |
| Editor | monaco-editor |
| Terminal | @xterm/xterm, node-pty (rebuilt with @electron/rebuild) |
| Language servers | vscode-languageserver protocol, monaco-languageclient |
| Search | ripgrep binary |
| Git | simple-git |
| File watch | chokidar |
| AI | provider SDKs behind one `LLMProvider` interface; MCP TypeScript SDK |
| Tests | Vitest (unit), Playwright for Electron (E2E) |
| Quality | ESLint, Prettier, Husky pre-commit, GitHub Actions CI |
| Packaging | electron-builder, electron-updater |

## 8. Target project structure
```
mini-ide/
  src/
    main/            window, ipc, services (fs, git, search, pty, settings, updater)
    preload/         typed API bridge
    renderer/        React app: workbench, editor, explorer, terminal, scm, agent, browser
    shared/          types and IPC channel names
    agent/           LLMProvider, tool registry, permission engine, run store, MCP client
    extension-host/  extension process and API shim
  resources/         icons, bundled ripgrep, default themes
  tests/             unit and e2e
  build/             electron-builder config, entitlements, icons
  .github/workflows/ ci.yml, release.yml
  SRS.md  AGENT_PROMPT.md  README.md
```

## 9. Deployment and release

### 9.1 Packaging
Build with `electron-builder`: NSIS installer and portable `.exe` (Windows), signed and notarized `.dmg` for x64 and arm64 (macOS), `.AppImage`, `.deb` and `.rpm` (Linux). Native modules (`node-pty`) are rebuilt per platform and listed under `asarUnpack`.

### 9.2 CI/CD
- `ci.yml`: on every push and PR, run install, lint, typecheck, unit tests and a headless Playwright smoke test on Ubuntu.
- `release.yml`: on a `v*` tag, build on a matrix of windows-latest, macos-latest, ubuntu-latest, then publish artifacts to a GitHub Release (`electron-builder --publish always`).

### 9.3 Code signing
- Windows: an Authenticode certificate, or Azure Trusted Signing. Without signing, SmartScreen warns users.
- macOS: Apple Developer account (paid), Developer ID certificate, notarization via `notarytool`. Required for the app to open without warnings.
- Secrets live in GitHub Actions secrets, never in the repo.

### 9.4 Updates and versioning
Semantic versioning. `electron-updater` checks GitHub Releases on startup and every 4 hours; user chooses when to restart. Keep stable and beta channels.

### 9.5 Distribution
GitHub Releases first. Then a download page (GitHub Pages or Vercel), and optionally winget, Homebrew cask, and Snap/Flathub.

### 9.6 Optional web deployment
A browser version serves the renderer over HTTPS and replaces IPC with a WebSocket backend (Node) for fs, terminal and git, run in a per-user Docker container. Deploy the container to a VPS, Fly.io or Render behind auth. Never expose the backend without authentication, since it gives shell access.

## 10. Acceptance criteria per milestone
| Milestone | Done when |
|---|---|
| M0 Foundation | TypeScript + Vite build runs; the current mini IDE behavior is preserved; CI is green |
| M1 Core editor | FR-1 to FR-19 (M items) pass E2E: open folder, edit, save, search, palette, quick open, session restore |
| M2 Terminal | FR-20 to FR-23 work on all three OSes |
| M3 Language | FR-24 to FR-26 work for TS and Python on a sample project |
| M4 Git | FR-28, FR-29 work on a real repo; diff view opens from the panel |
| M5 AI core | FR-42 to FR-48 work: chat, inline edit, agent mode with approvals and revert |
| M6 Agent extras | FR-49 to FR-54: manager, artifacts, browser, MCP, rules, cost limits |
| M7 Extensibility | FR-38 to FR-41 load a sample extension that adds a command and a theme |
| M8 Release | Signed installers on all OSes, auto-update verified from vX to vX+1, README and download page live |

## 11. Version control and maintenance

### 11.1 Requirements
| ID | Requirement | Pri |
|---|---|---|
| FR-57 | Source lives in a GitHub repository with a protected `main` branch; every change arrives through a branch and a pull request with passing CI | M |
| FR-58 | Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`); a commit-msg hook enforces the format | M |
| FR-59 | `CHANGELOG.md` is generated from commit messages at each release (release-please or changesets) | S |
| FR-60 | Dependabot opens weekly dependency PRs; a weekly scheduled workflow runs the full test suite and `npm audit` | S |
| FR-61 | Issue templates (bug, feature) and a PR template with a test checklist | C |
| FR-62 | A public `ROADMAP.md` and a `docs/DAILY_LOG.md` where each working day's progress is recorded | S |

### 11.2 Branching model
`main` is always releasable. Work happens on `feat/<name>`, `fix/<name>` or `chore/<name>` branches, merged by squash PR. Releases are tags `vMAJOR.MINOR.PATCH` on `main`.

### 11.3 Daily maintenance routine
Each working day: pull `main`, pick one small item from the roadmap or issue list, implement it with tests, commit in small steps, push, open or update the PR, and add a line to `docs/DAILY_LOG.md`. Weekly: merge Dependabot PRs, review open issues, cut a patch release if there are fixes. Monthly: update Electron and Monaco, run a performance check against the NFR targets.
