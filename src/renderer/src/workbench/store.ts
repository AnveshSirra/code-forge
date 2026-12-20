import { create } from 'zustand'
import type { DirectoryEntry } from '@shared/ipc'

export interface OpenFile {
  path: string
  name: string
  content: string
  savedContent: string
}

interface WorkbenchState {
  workspacePath: string | null
  directoryEntries: Map<string, DirectoryEntry[]>
  openFiles: OpenFile[]
  activeFilePath: string | null
  statusMessage: string
  openWorkspace(): Promise<void>
  loadDirectory(directoryPath: string): Promise<void>
  openFile(filePath: string, name: string): Promise<void>
  setFileContent(filePath: string, content: string): void
  saveFile(filePath: string): Promise<void>
  activateFile(filePath: string): void
  closeFile(filePath: string): void
}

export const useWorkbenchStore = create<WorkbenchState>((set, get) => ({
  workspacePath: null,
  directoryEntries: new Map(),
  openFiles: [],
  activeFilePath: null,
  statusMessage: 'Ready',

  async openWorkspace() {
    try {
      const workspacePath = await window.miniIde.openWorkspace()
      if (!workspacePath) return
      set({
        workspacePath,
        directoryEntries: new Map(),
        openFiles: [],
        activeFilePath: null,
        statusMessage: workspacePath,
      })
      await get().loadDirectory(workspacePath)
    } catch (error) {
      set({ statusMessage: getErrorMessage(error) })
    }
  },

  async loadDirectory(directoryPath) {
    try {
      const entries = await window.miniIde.readDirectory(directoryPath)
      set((state) => {
        const directoryEntries = new Map(state.directoryEntries)
        directoryEntries.set(directoryPath, entries)
        return { directoryEntries }
      })
    } catch (error) {
      set({ statusMessage: getErrorMessage(error) })
    }
  },

  async openFile(filePath, name) {
    const existing = get().openFiles.find((file) => file.path === filePath)
    if (existing) {
      set({ activeFilePath: filePath })
      return
    }
    try {
      const content = await window.miniIde.readTextFile(filePath)
      set((state) => ({
        openFiles: [...state.openFiles, { path: filePath, name, content, savedContent: content }],
        activeFilePath: filePath,
        statusMessage: filePath,
      }))
    } catch (error) {
      set({ statusMessage: getErrorMessage(error) })
    }
  },

  setFileContent(filePath, content) {
    set((state) => ({
      openFiles: state.openFiles.map((file) =>
        file.path === filePath ? { ...file, content } : file,
      ),
    }))
  },

  async saveFile(filePath) {
    const file = get().openFiles.find((item) => item.path === filePath)
    if (!file) return
    try {
      await window.miniIde.writeTextFile(filePath, file.content)
      set((state) => ({
        openFiles: state.openFiles.map((item) =>
          item.path === filePath ? { ...item, savedContent: item.content } : item,
        ),
        statusMessage: `Saved ${file.name}`,
      }))
    } catch (error) {
      set({ statusMessage: getErrorMessage(error) })
    }
  },

  activateFile(filePath) {
    set({ activeFilePath: filePath })
  },

  closeFile(filePath) {
    const file = get().openFiles.find((item) => item.path === filePath)
    if (!file) return
    if (
      file.content !== file.savedContent &&
      !window.confirm(`Discard unsaved changes to ${file.name}?`)
    )
      return
    set((state) => {
      const openFiles = state.openFiles.filter((item) => item.path !== filePath)
      const index = state.openFiles.findIndex((item) => item.path === filePath)
      const next = openFiles[Math.min(index, openFiles.length - 1)]
      return {
        openFiles,
        activeFilePath:
          state.activeFilePath === filePath ? (next?.path ?? null) : state.activeFilePath,
      }
    })
  },
}))

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.'
}
