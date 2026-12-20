const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  saveFileDialog: (defaultName) => ipcRenderer.invoke('dialog:saveFile', defaultName),
  readDir: (dir) => ipcRenderer.invoke('fs:readDir', dir),
  readFile: (file) => ipcRenderer.invoke('fs:readFile', file),
  writeFile: (file, content) => ipcRenderer.invoke('fs:writeFile', file, content),
  createFile: (file) => ipcRenderer.invoke('fs:createFile', file),
  createDir: (dir) => ipcRenderer.invoke('fs:createDir', dir),
  deletePath: (target) => ipcRenderer.invoke('fs:delete', target),
  renamePath: (oldPath, newPath) => ipcRenderer.invoke('fs:rename', oldPath, newPath),
  searchFiles: (root, query) => ipcRenderer.invoke('search:files', root, query),
  runCommand: (command, cwd) => ipcRenderer.invoke('terminal:run', command, cwd),
  stopCommand: (id) => ipcRenderer.invoke('terminal:stop', id),
  configureAI: (config) => ipcRenderer.invoke('ai:setConfig', config),
  chat: (messages) => ipcRenderer.invoke('ai:chat', messages),
  onMenu: (channel, callback) => ipcRenderer.on(channel, callback),
  onTerminalData: (callback) => ipcRenderer.on('terminal:data', (_event, data) => callback(data)),
});
