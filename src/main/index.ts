import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { z } from 'zod'
import { ipcChannels } from '../shared/channels'
import { directoryEntrySchema, pathSchema, writeFileSchema } from '../shared/ipc'
import { WorkspaceService } from './services/workspace'

const currentDirectory = path.dirname(fileURLToPath(import.meta.url))
const workspace = new WorkspaceService()

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (!result.success)
    throw new Error(`Invalid IPC request: ${result.error.issues[0]?.message ?? 'invalid payload'}`)
  return result.data
}

function registerIpcHandlers(): void {
  ipcMain.handle(ipcChannels.openWorkspace, async () => {
    let selectedPath: string | undefined
    if (!app.isPackaged && process.env.MINI_IDE_E2E === '1' && process.env.MINI_IDE_E2E_WORKSPACE) {
      selectedPath = parse(pathSchema, process.env.MINI_IDE_E2E_WORKSPACE)
    } else {
      const result = await dialog.showOpenDialog({
        properties: ['openDirectory'],
        title: 'Open Workspace Folder',
      })
      if (result.canceled) return null
      selectedPath = result.filePaths[0]
    }

    return selectedPath ? workspace.setRoot(selectedPath) : null
  })

  ipcMain.handle(ipcChannels.readDirectory, async (_event, input: unknown) => {
    const requestedPath = parse(pathSchema, input)
    return parse(z.array(directoryEntrySchema), await workspace.readDirectory(requestedPath))
  })

  ipcMain.handle(ipcChannels.readTextFile, async (_event, input: unknown) => {
    const requestedPath = parse(pathSchema, input)
    return workspace.readTextFile(requestedPath)
  })

  ipcMain.handle(ipcChannels.writeTextFile, async (_event, input: unknown) => {
    const payload = parse(writeFileSchema, input)
    await workspace.writeTextFile(payload.path, payload.content)
  })
}

function createWindow(): BrowserWindow {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 720,
    minHeight: 480,
    backgroundColor: '#1e1e1e',
    webPreferences: {
      preload: path.join(currentDirectory, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  window.webContents.on('will-navigate', (event) => {
    event.preventDefault()
  })
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  const rendererUrl = process.env.ELECTRON_RENDERER_URL
  if (rendererUrl) void window.loadURL(rendererUrl)
  else void window.loadFile(path.join(currentDirectory, '../renderer/index.html'))
  return window
}

app.whenReady().then(() => {
  registerIpcHandlers()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
