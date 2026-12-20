import { contextBridge, ipcRenderer } from 'electron'
import type { MiniIdeApi } from '../shared/ipc'
import { ipcChannels } from '../shared/channels'

const api: MiniIdeApi = {
  openWorkspace: () => ipcRenderer.invoke(ipcChannels.openWorkspace),
  readDirectory: (directoryPath) => ipcRenderer.invoke(ipcChannels.readDirectory, directoryPath),
  readTextFile: (filePath) => ipcRenderer.invoke(ipcChannels.readTextFile, filePath),
  writeTextFile: (filePath, content) =>
    ipcRenderer.invoke(ipcChannels.writeTextFile, { path: filePath, content }),
}

contextBridge.exposeInMainWorld('miniIde', api)
