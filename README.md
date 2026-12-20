# Nova IDE

A VS Code-style desktop IDE built with Electron and Monaco Editor.

## Run

```bash
npm install
npm start
```

## Features
- Open local folders and browse a lazy-loaded file explorer
- Create files and folders, open text files, and save with Ctrl+S / Cmd+S
- Monaco editing with syntax highlighting, IntelliSense, minimap, find/replace, and multi-cursor support
- Tabs with unsaved-change indicators
- Workspace text search
- Integrated terminal with command history and persistent folder context
- Dedicated Terminal, Problems, Output, and Ports bottom panels
- 30 selectable editor themes and built-in Monaco language support
- AI chat using a user-configured OpenAI-compatible endpoint; the API key is kept in memory and workspace files are not included automatically
- Activity bar, status bar, dark theme, and application menu

## AI chat setup

Open the Chat view, select the settings gear, then enter an OpenAI-compatible API base URL, model name, and API key. Remote endpoints must use HTTPS. The key is only kept in memory for the current app session. Chat messages are sent to the configured endpoint when you submit them; workspace files are not attached automatically.

## Extensions

Nova includes Monaco's built-in language editing features and lists the supported language families in the Extensions view. It can link to Open VSX for discovery, but it does not yet host or install VS Code extension packages.

## Structure

```text
main.js            Electron process, menus, file-system IPC, search, and terminal
preload.js         Secure context bridge for renderer-to-main communication
renderer/
  index.html       IDE layout
  styles.css       VS Code-inspired dark theme
  renderer.js      Monaco, tabs, explorer, search, and terminal behavior
```
