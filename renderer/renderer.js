const monacoBase = new URL('../node_modules/monaco-editor/min/', location.href).href;
require.config({ paths: { vs: monacoBase + 'vs' } });
self.MonacoEnvironment = {
  getWorkerUrl: () => 'data:text/javascript;charset=utf-8,' + encodeURIComponent(
    `self.MonacoEnvironment={baseUrl:'${monacoBase}'};importScripts('${monacoBase}vs/base/worker/workerMain.js');`
  ),
};

const $ = (id) => document.getElementById(id);
const openFiles = new Map();
const themes = [
  ['Dark+', 'dark', '#1e1e1e', '#252526', '#d4d4d4', '#007acc'],
  ['Light+', 'light', '#ffffff', '#f3f3f3', '#333333', '#0066b8'],
  ['Dark Modern', 'dark', '#1f1f1f', '#181818', '#cccccc', '#0078d4'],
  ['Light Modern', 'light', '#ffffff', '#f8f8f8', '#333333', '#0078d4'],
  ['Monokai', 'dark', '#272822', '#1e1f1c', '#f8f8f2', '#a6e22e'],
  ['Monokai Dimmed', 'dark', '#1e1f1c', '#181915', '#c5c8c6', '#a6e22e'],
  ['Solarized Dark', 'dark', '#002b36', '#073642', '#839496', '#268bd2'],
  ['Solarized Light', 'light', '#fdf6e3', '#eee8d5', '#586e75', '#268bd2'],
  ['Dracula', 'dark', '#282a36', '#21222c', '#f8f8f2', '#bd93f9'],
  ['Nord', 'dark', '#2e3440', '#3b4252', '#d8dee9', '#88c0d0'],
  ['One Dark Pro', 'dark', '#282c34', '#21252b', '#abb2bf', '#61afef'],
  ['GitHub Dark', 'dark', '#0d1117', '#161b22', '#e6edf3', '#2f81f7'],
  ['GitHub Light', 'light', '#ffffff', '#f6f8fa', '#1f2328', '#0969da'],
  ['Night Owl', 'dark', '#011627', '#0b253a', '#d6deeb', '#82aaff'],
  ['Tokyo Night', 'dark', '#1a1b26', '#16161e', '#c0caf5', '#7aa2f7'],
  ['Abyss', 'dark', '#000c18', '#001221', '#6688cc', '#4fc1ff'],
  ['Quiet Light', 'light', '#f5f5f5', '#e8e8e8', '#333333', '#3182bd'],
  ['Kimbie Dark', 'dark', '#221a0f', '#18130b', '#d3af86', '#98676a'],
  ['Red', 'dark', '#390000', '#2b0000', '#f8f8f8', '#ff5f5f'],
  ['Tomorrow Night Blue', 'dark', '#002451', '#001d42', '#ffffff', '#bbdaff'],
  ['Cobalt2', 'dark', '#193549', '#122738', '#ffffff', '#ffc600'],
  ['Palenight', 'dark', '#292d3e', '#232635', '#a6accd', '#c792ea'],
  ['Ayu Dark', 'dark', '#0a0e14', '#10151c', '#b3b1ad', '#e6b450'],
  ['Ayu Light', 'light', '#fafafa', '#f3f3f3', '#5c6166', '#ff9940'],
  ['Gruvbox Dark', 'dark', '#282828', '#1d2021', '#ebdbb2', '#fabd2f'],
  ['Gruvbox Light', 'light', '#fbf1c7', '#f2e5bc', '#3c3836', '#d79921'],
  ['Catppuccin Mocha', 'dark', '#1e1e2e', '#181825', '#cdd6f4', '#cba6f7'],
  ['Catppuccin Latte', 'light', '#eff1f5', '#e6e9ef', '#4c4f69', '#8839ef'],
  ['Andromeda', 'dark', '#23262e', '#1b1d24', '#e3e3e3', '#00e8c6'],
  ['Material Palenight', 'dark', '#292d3e', '#232635', '#a6accd', '#c792ea'],
];
const themeId = (name) => `nova-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '')}`;
let editor, monaco, activePath = null, rootDir = null, terminalHistory = [], historyIndex = 0;
let chatMessages = [];
let currentTerminalId = null;
const finishedTerminalIds = new Set();
let currentTerminalCommand = '';

require(['vs/editor/editor.main'], (m) => {
  monaco = m;
  for (const [name, base, background, panel, foreground, accent] of themes) {
    const id = themeId(name);
    monaco.editor.defineTheme(id, {
      base: base === 'light' ? 'vs' : 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': background,
        'editor.foreground': foreground,
        'editorLineNumber.foreground': base === 'light' ? '#8a8a8a' : '#858585',
        'editorLineNumber.activeForeground': foreground,
        'editor.selectionBackground': `${accent}55`,
        'editorCursor.foreground': accent,
        'editorWidget.background': panel,
        'editorSuggestWidget.background': panel,
      },
    });
    const option = document.createElement('option');
    option.value = id;
    option.textContent = name;
    $('theme-picker').appendChild(option);
  }
  $('theme-picker').value = themeId('Dark+');
  $('theme-picker').title = 'Theme: Dark+';
  editor = monaco.editor.create($('editor-host'), {
    theme: 'nova-dark', automaticLayout: true, fontSize: 14,
    minimap: { enabled: true }, model: null, smoothScrolling: true,
    padding: { top: 8 },
  });
  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, saveActive);
  editor.onDidChangeCursorPosition(({ position }) => {
    $('status-position').textContent = `Ln ${position.lineNumber}, Col ${position.column}`;
  });
  editor.onDidChangeModel(() => {
    if (!editor.getModel()) return;
    const lang = editor.getModel().getLanguageId();
    $('status-language').textContent = lang === 'plaintext' ? 'Plain Text' : lang.replace(/^(.)/, (c) => c.toUpperCase());
  });
  monaco.editor.onDidChangeMarkers(() => renderProblems());
  renderProblems();
});

function languageFor(file) {
  const ext = '.' + file.split('.').pop().toLowerCase();
  const lang = monaco.languages.getLanguages().find((l) => l.extensions?.includes(ext));
  return lang ? lang.id : 'plaintext';
}

async function openFolder() {
  const dir = await window.api.openFolder();
  if (!dir) return;
  rootDir = dir;
  const name = dir.split(/[\\/]/).pop();
  $('folder-name').textContent = name.toUpperCase();
  $('title-folder').textContent = `${name} — Nova IDE`;
  $('tree').innerHTML = '';
  await renderDir(dir, $('tree'), 0);
  $('git-message').textContent = 'Refresh source control by running git status in the terminal.';
}

async function renderDir(dir, container, depth) {
  const entries = await window.api.readDir(dir);
  for (const e of entries) {
    const row = document.createElement('div');
    row.className = 'row'; row.tabIndex = 0;
    row.style.paddingLeft = 8 + depth * 14 + 'px';
    row.dataset.path = e.path;
    row.innerHTML = `<span class="twisty">${e.isDir ? '▸' : ''}</span><span class="file-icon">${e.isDir ? '▰' : '·'}</span><span></span>`;
    row.lastElementChild.textContent = e.name;
    container.appendChild(row);

    if (e.isDir) {
      const children = document.createElement('div'); children.hidden = true;
      container.appendChild(children);
      let loaded = false;
      const toggle = async () => {
        children.hidden = !children.hidden;
        row.querySelector('.twisty').textContent = children.hidden ? '▸' : '▾';
        if (!loaded) { loaded = true; await renderDir(e.path, children, depth + 1); }
      };
      row.onclick = toggle;
      row.onkeydown = (ev) => ev.key === 'Enter' && toggle();
    } else {
      row.onclick = () => openFile(e.path, e.name);
      row.onkeydown = (ev) => ev.key === 'Enter' && openFile(e.path, e.name);
    }
  }
}

async function openFile(path, name) {
  if (!openFiles.has(path)) {
    let content;
    try { content = await window.api.readFile(path); }
    catch { alert(`Can't open ${name} as text. It may be a binary file.`); return; }
    const model = monaco.editor.createModel(content, languageFor(path));
    const entry = { model, name, saved: content, dirty: false };
    model.onDidChangeContent(() => {
      entry.dirty = model.getValue() !== entry.saved;
      renderTabs();
    });
    openFiles.set(path, entry);
  }
  activate(path);
}

function activate(path) {
  activePath = path;
  editor.setModel(openFiles.get(path).model);
  editor.focus();
  $('empty').classList.add('hidden');
  renderTabs();
}

function closeTab(path) {
  const f = openFiles.get(path);
  if (f.dirty && !confirm(`Discard unsaved changes to ${f.name}?`)) return;
  f.model.dispose(); openFiles.delete(path);
  if (activePath === path) {
    const next = [...openFiles.keys()].pop();
    if (next) activate(next);
    else { activePath = null; editor.setModel(null); $('empty').classList.remove('hidden'); renderTabs(); }
  } else renderTabs();
}

function renderTabs() {
  const bar = $('tabs'); bar.innerHTML = '';
  for (const [path, f] of openFiles) {
    const tab = document.createElement('div');
    tab.className = 'tab' + (path === activePath ? ' active' : ''); tab.tabIndex = 0;
    tab.innerHTML = '<span></span><button class="close" aria-label="Close"></button>';
    tab.firstElementChild.textContent = f.name;
    tab.lastElementChild.innerHTML = f.dirty ? '<span class="dirty">●</span>' : '×';
    tab.lastElementChild.onclick = (ev) => { ev.stopPropagation(); closeTab(path); };
    tab.onclick = () => activate(path);
    tab.onkeydown = (ev) => ev.key === 'Enter' && activate(path);
    bar.appendChild(tab);
  }
}

async function saveActive() {
  if (!activePath) return;
  const f = openFiles.get(activePath); if (!f) return;
  const text = f.model.getValue();
  await window.api.writeFile(activePath, text);
  f.saved = text; f.dirty = false; renderTabs();
}

function selectPanel(name) {
  document.querySelectorAll('.activity').forEach((b) => b.classList.toggle('active', b.dataset.panel === name));
  document.querySelectorAll('.panel-view').forEach((p) => p.classList.remove('active'));
  const panel = $(`${name}-panel`); if (panel) panel.classList.add('active');
}

function showBottom(view = 'terminal') {
  $('bottom-panel').hidden = false;
  $('bottom-toggle').hidden = true;
  document.querySelectorAll('.bottom-tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.bottom === view));
  document.querySelectorAll('.bottom-view').forEach((item) => item.classList.toggle('active', item.id === `${view}-view`));
  editor?.layout();
}

function renderProblems() {
  if (!monaco) return;
  const all = [...openFiles.values()].flatMap((file) => monaco.editor.getModelMarkers({ resource: file.model.uri }));
  $('problem-count').textContent = all.length ? ` ${all.length}` : '';
  $('status-problem-count').textContent = String(all.length);
  const list = $('problems-list');
  list.innerHTML = '';
  if (!all.length) {
    list.textContent = 'No problems detected in open files.';
    list.className = 'empty-panel';
    return;
  }
  list.className = '';
  for (const issue of all) {
    const item = document.createElement('div');
    item.className = 'problem-item';
    const message = document.createElement('span');
    const uri = document.createElement('span');
    message.textContent = `${issue.message}  [${issue.startLineNumber}:${issue.startColumn}]`;
    uri.textContent = issue.resource.path.split('/').pop();
    item.append(message, uri);
    item.onclick = () => {
      const file = [...openFiles.entries()].find(([, value]) => value.model.uri.toString() === issue.resource.toString());
      if (file) {
        activate(file[0]);
        editor.setPosition({ lineNumber: issue.startLineNumber, column: issue.startColumn });
        editor.revealLineInCenter(issue.startLineNumber);
      }
    };
    list.appendChild(item);
  }
}

function appendOutput(text, level = '') {
  if (!text) return;
  const line = document.createElement('div');
  line.className = `output-line ${level}`;
  line.textContent = `[${new Date().toLocaleTimeString()}] ${text}`;
  $('output-log').appendChild(line);
  $('output-log').scrollTop = $('output-log').scrollHeight;
}

function updatePorts(text) {
  const matches = text.match(/(?:https?:\/\/)?(?:localhost|127\.0\.0\.1):\d{2,5}/g) || [];
  if (!matches.length) return;
  const unique = new Set([...$('ports-list').querySelectorAll('[data-port]')].map((node) => node.dataset.port));
  for (const address of matches) {
    const normalized = address.startsWith('http') ? address : `http://${address}`;
    if (unique.has(normalized)) continue;
    unique.add(normalized);
    const row = document.createElement('div');
    row.className = 'port-item';
    row.dataset.port = normalized;
    row.textContent = `${normalized}  — detected in terminal output`;
    $('ports-list').className = '';
    $('ports-list').appendChild(row);
  }
}

function renderExtensions() {
  const items = [
    ['JavaScript / TypeScript', 'Syntax, completion, diagnostics'],
    ['JSON', 'Syntax and schema-aware editing'],
    ['HTML', 'Syntax and tag completion'],
    ['CSS / SCSS / Less', 'Syntax and completion'],
    ['Markdown', 'Syntax highlighting'],
    ['Python', 'Syntax highlighting'],
    ['Java / C# / C++ / Go / Rust', 'Syntax highlighting'],
  ];
  const list = $('extension-list');
  for (const [name, description] of items) {
    const item = document.createElement('div');
    item.className = 'extension-item';
    const title = document.createElement('strong');
    const detail = document.createElement('span');
    title.textContent = name;
    detail.textContent = description;
    item.append(title, detail);
    list.appendChild(item);
  }
}

function addChatMessage(role, text) {
  const message = document.createElement('div');
  message.className = `chat-message ${role}`;
  const heading = document.createElement('strong');
  const body = document.createElement('div');
  heading.textContent = role === 'user' ? 'You' : 'Nova Assistant';
  body.textContent = text;
  message.append(heading, body);
  $('chat-transcript').appendChild(message);
  $('chat-transcript').scrollTop = $('chat-transcript').scrollHeight;
}

async function configureChat() {
  const endpoint = prompt('OpenAI-compatible API base URL:', 'https://api.openai.com/v1');
  if (!endpoint) return;
  const model = prompt('Model name:', 'gpt-4o-mini');
  if (!model) return;
  const apiKey = prompt('API key (held in memory until Nova closes):');
  if (!apiKey) return;
  try {
    await window.api.configureAI({ endpoint, model, apiKey });
    $('chat-status').textContent = `Ready · ${model}`;
    appendOutput('AI chat provider configured.');
  } catch (error) {
    $('chat-status').textContent = 'Configuration failed';
    alert(error.message);
  }
}

async function sendChat(event) {
  event.preventDefault();
  const input = $('chat-input');
  const content = input.value.trim();
  if (!content) return;
  input.value = '';
  chatMessages.push({ role: 'user', content });
  addChatMessage('user', content);
  $('chat-send').disabled = true;
  $('chat-status').textContent = 'Thinking…';
  try {
    const reply = await window.api.chat([
      { role: 'system', content: 'You are Nova Assistant, a helpful coding assistant. Only use workspace details the user includes in their messages; you cannot inspect local files.' },
      ...chatMessages,
    ]);
    chatMessages.push({ role: 'assistant', content: reply });
    addChatMessage('assistant', reply);
    $('chat-status').textContent = 'Ready';
  } catch (error) {
    chatMessages.pop();
    $('chat-status').textContent = 'Request failed';
    addChatMessage('assistant', `Could not get a response: ${error.message}`);
  } finally {
    $('chat-send').disabled = false;
    input.focus();
  }
}

function applyTheme(id) {
  if (!monaco) return;
  const theme = themes.find(([name]) => themeId(name) === id);
  if (!theme) return;
  const [, , background, panel, foreground, accent] = theme;
  monaco.editor.setTheme(id);
  document.documentElement.style.setProperty('--bg', background);
  document.documentElement.style.setProperty('--panel', panel);
  document.documentElement.style.setProperty('--text', foreground);
  document.documentElement.style.setProperty('--accent', accent);
  $('theme-picker').title = `Theme: ${theme[0]}`;
}

async function refreshExplorer() {
  if (!rootDir) return;
  $('tree').innerHTML = '';
  await renderDir(rootDir, $('tree'), 0);
}

function parentPath(file) {
  return file.replace(/[\\/][^\\/]+$/, '') || file;
}

async function createInWorkspace(isFolder) {
  if (!rootDir) return openFolder();
  const name = prompt(isFolder ? 'Folder name' : 'File name');
  if (!name?.trim()) return;
  const target = `${rootDir.replace(/[\\/]$/, '')}${navigator.platform.includes('Win') ? '\\' : '/'}${name.trim()}`;
  if (isFolder) await window.api.createDir(target); else await window.api.createFile(target);
  await refreshExplorer();
  if (!isFolder) openFile(target, name.trim());
}

let searchTimer;
async function runSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(async () => {
    if (!rootDir) return;
    const query = $('search-input').value.trim();
    const container = $('search-results'); container.innerHTML = '';
    if (!query) { $('search-count').textContent = ''; return; }
    const matches = await window.api.searchFiles(rootDir, query);
    $('search-count').textContent = matches.length ? String(matches.length) : '';
    for (const m of matches) {
      const item = document.createElement('div'); item.className = 'search-result';
      const relative = m.file.startsWith(rootDir) ? m.file.slice(rootDir.length).replace(/^\\/, '').replace(/^\//, '') : m.file;
      item.innerHTML = '<span class="match"></span><span class="path"></span>';
      item.querySelector('.match').textContent = m.text;
      item.querySelector('.path').textContent = `${relative}:${m.line}:${m.column}`;
      item.onclick = () => openFile(m.file, relative.split(/[\\/]/).pop());
      container.appendChild(item);
    }
  }, 250);
}

function addTerminal(text, className = '') {
  const div = document.createElement('div');
  div.textContent = text; if (className) div.className = className;
  $('terminal-output').appendChild(div);
  $('terminal-output').scrollTop = $('terminal-output').scrollHeight;
}

function toggleTerminal(show) {
  if (show === false) {
    $('bottom-panel').hidden = true;
    $('bottom-toggle').hidden = false;
    editor?.layout();
    return;
  }
  showBottom('terminal');
  $('terminal-command').focus();
}

async function runTerminalCommand(command) {
  if (!command?.trim()) return;
  terminalHistory.push(command); historyIndex = terminalHistory.length;
  addTerminal(`${rootDir ? '> ' : '$ '}${command}`, 'command');

  const powerCd = /^cd(?:\s+(.+))?$/i.exec(command);
  if (powerCd && rootDir) {
    const target = powerCd[1]?.trim().replace(/^['"]|['"]$/g, '');
    if (!target || target === '~') rootDir = rootDir;
    else if (target === '..') rootDir = parentPath(rootDir);
    else if (/^[A-Za-z]:[\\/]/.test(target)) rootDir = target;
    else rootDir = `${rootDir.replace(/[\\/]$/, '')}${navigator.platform.includes('Win') ? '\\' : '/'}${target}`;
    $('title-folder').textContent = `${rootDir.split(/[\\/]/).pop()} — Nova IDE`;
    addTerminal(rootDir);
    await refreshExplorer();
    return;
  }

  currentTerminalCommand = command;
  const id = await window.api.runCommand(command, rootDir || undefined);
  if (id !== null) {
    currentTerminalId = finishedTerminalIds.has(id) ? null : id;
    finishedTerminalIds.delete(id);
  }
}

$('open-folder').onclick = openFolder;
$('empty-open').onclick = openFolder;
$('new-file').onclick = () => createInWorkspace(false);
$('new-folder').onclick = () => createInWorkspace(true);
$('search-input').oninput = runSearch;
$('close-bottom').onclick = () => toggleTerminal(false);
$('bottom-toggle').onclick = () => toggleTerminal();
$('status-terminal').onclick = () => toggleTerminal();
$('status-problems').onclick = () => showBottom('problems');
$('clear-terminal').onclick = () => { $('terminal-output').innerHTML = ''; };
$('terminal-command').onkeydown = (ev) => {
  if (ev.key === 'Enter') {
    const command = ev.currentTarget.value;
    ev.currentTarget.value = '';
    runTerminalCommand(command);
  } else if (ev.key === 'c' && ev.ctrlKey && currentTerminalId !== null) {
    window.api.stopCommand(currentTerminalId);
  } else if (ev.key === 'ArrowUp') {
    historyIndex = Math.max(0, historyIndex - 1);
    ev.currentTarget.value = terminalHistory[historyIndex] || '';
  } else if (ev.key === 'ArrowDown') {
    historyIndex = Math.min(terminalHistory.length, historyIndex + 1);
    ev.currentTarget.value = terminalHistory[historyIndex] || '';
  }
};

window.api.onTerminalData(({ id, stream, data, code }) => {
  if (stream === 'close') {
    finishedTerminalIds.add(id);
    if (id === currentTerminalId) currentTerminalId = null;
    appendOutput(`Process exited with code ${code}.`);
    if (currentTerminalCommand.trim().startsWith('git ') && rootDir) {
      $('git-message').textContent = 'Git command finished. See the Output panel for command output.';
    }
    return;
  }
  addTerminal(data, stream === 'stderr' ? 'error' : '');
  appendOutput(data.trimEnd(), stream === 'stderr' ? 'error' : '');
  updatePorts(data);
  if (currentTerminalCommand.trim().startsWith('git ') && rootDir) {
    $('git-message').textContent = data.trim() || 'Git command running…';
  }
});

document.querySelectorAll('.activity[data-panel]').forEach((button) => {
  button.onclick = () => selectPanel(button.dataset.panel);
});
document.querySelectorAll('.bottom-tab').forEach((button) => {
  button.onclick = () => showBottom(button.dataset.bottom);
});
$('theme-picker').onchange = (event) => applyTheme(event.target.value);
$('chat-settings').onclick = configureChat;
$('chat-form').onsubmit = sendChat;
$('open-marketplace').onclick = () => window.open('https://open-vsx.org/', '_blank', 'noopener');
renderExtensions();

window.api.onMenu('menu:openFolder', openFolder);
window.api.onMenu('menu:save', saveActive);
window.api.onMenu('menu:explorer', () => selectPanel('explorer'));
window.api.onMenu('menu:terminal', () => toggleTerminal());
window.api.onMenu('menu:chat', () => selectPanel('chat'));
