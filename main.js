const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const { spawn } = require('child_process');

let aiConfig = null;
let nextTerminalId = 1;
const terminalProcesses = new Map();

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 720,
    minHeight: 480,
    backgroundColor: '#17191f',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url === 'https://open-vsx.org/') shell.openExternal(url);
    return { action: 'deny' };
  });
  win.loadFile('renderer/index.html');

  const template = [
    { label: 'File', submenu: [
      { label: 'Open Folder', accelerator: 'CmdOrCtrl+K CmdOrCtrl+O', click: () => win.webContents.send('menu:openFolder') },
      { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => win.webContents.send('menu:save') },
      { type: 'separator' },
      { role: 'quit' },
    ] },
    { label: 'Edit', submenu: [
      { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
      { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
    ] },
    { label: 'View', submenu: [
      { label: 'Toggle Explorer', accelerator: 'CmdOrCtrl+Shift+E', click: () => win.webContents.send('menu:explorer') },
      { label: 'Toggle Terminal', accelerator: 'Ctrl+`', click: () => win.webContents.send('menu:terminal') },
      { label: 'Open AI Chat', click: () => win.webContents.send('menu:chat') },
      { role: 'reload' }, { role: 'toggleDevTools' },
    ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

ipcMain.handle('dialog:openFolder', async () => {
  const res = await dialog.showOpenDialog({ properties: ['openDirectory'] });
  return res.canceled ? null : res.filePaths[0];
});

ipcMain.handle('dialog:saveFile', async (_e, defaultName) => {
  const res = await dialog.showSaveDialog({ defaultPath: defaultName });
  return res.canceled ? null : res.filePath;
});

ipcMain.handle('fs:readDir', async (_e, dir) => {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  return entries
    .filter((e) => !['.git', 'node_modules', '.idea', '.vscode'].includes(e.name))
    .map((e) => ({ name: e.name, path: path.join(dir, e.name), isDir: e.isDirectory() }))
    .sort((a, b) => b.isDir - a.isDir || a.name.localeCompare(b.name));
});

ipcMain.handle('fs:readFile', (_e, file) => fs.readFile(file, 'utf8'));
ipcMain.handle('fs:writeFile', (_e, file, content) => fs.writeFile(file, content, 'utf8'));
ipcMain.handle('fs:createFile', async (_e, file) => { await fs.writeFile(file, '', 'utf8'); return file; });
ipcMain.handle('fs:createDir', (_e, dir) => fs.mkdir(dir, { recursive: true }));
ipcMain.handle('fs:delete', async (_e, target) => {
  const stat = await fs.stat(target);
  await (stat.isDirectory() ? fs.rm(target, { recursive: true, force: true }) : fs.rm(target, { force: true }));
});
ipcMain.handle('fs:rename', (_e, oldPath, newPath) => fs.rename(oldPath, newPath));

async function collectMatches(dir, query, matches, depth = 0) {
  if (depth > 12 || matches.length >= 500) return;
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (matches.length >= 500) break;
    if (entry.isDirectory()) {
      if (!['.git', 'node_modules', '.venv', 'dist', 'build'].includes(entry.name)) {
        await collectMatches(path.join(dir, entry.name), query, matches, depth + 1);
      }
    } else if (entry.isFile()) {
      const file = path.join(dir, entry.name);
      const data = await fs.readFile(file, 'utf8').catch(() => null);
      if (data === null) continue;
      data.split(/\r?\n/).forEach((line, index) => {
        if (line.toLowerCase().includes(query.toLowerCase())) {
          matches.push({ file, line: index + 1, column: line.toLowerCase().indexOf(query.toLowerCase()) + 1, text: line.trim().slice(0, 300) });
        }
      });
    }
  }
}

ipcMain.handle('search:files', async (_e, root, query) => {
  if (!root || !query) return [];
  const matches = [];
  await collectMatches(root, query, matches);
  return matches;
});

ipcMain.handle('terminal:run', async (_e, command, cwd) => {
  if (!command?.trim()) return null;
  const shell = process.platform === 'win32' ? 'powershell.exe' : '/bin/sh';
  const args = process.platform === 'win32'
    ? ['-NoLogo', '-NoProfile', '-Command', command]
    : ['-c', command];
  const child = spawn(shell, args, { cwd, windowsHide: true, env: process.env });
  const id = nextTerminalId++;
  terminalProcesses.set(id, child);
  const send = (stream, data) => {
    if (!_e.sender.isDestroyed()) _e.sender.send('terminal:data', { id, stream, data: data.toString() });
  };
  child.stdout.on('data', (data) => send('stdout', data));
  child.stderr.on('data', (data) => send('stderr', data));
  child.on('error', (error) => {
    send('stderr', `${error.message}\n`);
  });
  child.on('close', (code) => {
    terminalProcesses.delete(id);
    if (!_e.sender.isDestroyed()) _e.sender.send('terminal:data', { id, stream: 'close', code: code ?? 0 });
  });
  return id;
});

ipcMain.handle('terminal:stop', (_e, id) => {
  const child = terminalProcesses.get(id);
  if (child && !child.killed) child.kill();
});

ipcMain.handle('ai:setConfig', (_e, config) => {
  const endpoint = new URL(config.endpoint);
  if (!['https:', 'http:'].includes(endpoint.protocol)) {
    throw new Error('The AI endpoint must use HTTPS or HTTP.');
  }
  if (endpoint.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(endpoint.hostname)) {
    throw new Error('Use HTTPS for remote AI endpoints.');
  }
  if (!config.apiKey?.trim() || !config.model?.trim()) {
    throw new Error('Enter an API key and model name.');
  }
  aiConfig = {
    endpoint: endpoint.toString().replace(/\/$/, ''),
    apiKey: config.apiKey.trim(),
    model: config.model.trim(),
  };
  return true;
});

ipcMain.handle('ai:chat', async (_e, messages) => {
  if (!aiConfig) throw new Error('Configure an OpenAI-compatible endpoint in Chat settings first.');
  const url = `${aiConfig.endpoint}/chat/completions`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${aiConfig.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model: aiConfig.model, messages }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message || `AI request failed (${response.status}).`);
  }
  const reply = payload.choices?.[0]?.message?.content;
  if (typeof reply !== 'string') throw new Error('The AI endpoint returned no text response.');
  return reply;
});

app.whenReady().then(createWindow);
app.on('before-quit', () => {
  for (const child of terminalProcesses.values()) child.kill();
  terminalProcesses.clear();
});
app.on('window-all-closed', () => app.quit());
