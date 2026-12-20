import { promises as fs } from 'node:fs'
import path from 'node:path'
import type { DirectoryEntry } from '../../shared/ipc'

const hiddenDirectories = new Set(['.git', 'node_modules'])

export function isPathInside(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate)
  return (
    relative === '' ||
    (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative))
  )
}

export class WorkspaceService {
  private root: string | null = null

  async setRoot(selectedPath: string): Promise<string> {
    const root = await fs.realpath(selectedPath)
    const stat = await fs.stat(root)
    if (!stat.isDirectory()) throw new Error('The selected workspace must be a directory.')
    this.root = root
    return root
  }

  getRoot(): string {
    if (!this.root) throw new Error('Open a workspace before accessing files.')
    return this.root
  }

  async readDirectory(requestedPath: string): Promise<DirectoryEntry[]> {
    const directory = await this.resolvePath(requestedPath)
    const entries = await fs.readdir(directory, { withFileTypes: true })
    return entries
      .filter((entry) => !hiddenDirectories.has(entry.name))
      .map((entry) => ({
        name: entry.name,
        path: path.join(directory, entry.name),
        isDirectory: entry.isDirectory(),
      }))
      .sort((a, b) => Number(b.isDirectory) - Number(a.isDirectory) || a.name.localeCompare(b.name))
  }

  async readTextFile(requestedPath: string): Promise<string> {
    const file = await this.resolvePath(requestedPath)
    const stat = await fs.stat(file)
    if (!stat.isFile()) throw new Error('The selected path is not a file.')
    if (stat.size > 5 * 1024 * 1024)
      throw new Error('Files larger than 5 MB are not opened as text yet.')
    return fs.readFile(file, 'utf8')
  }

  async writeTextFile(requestedPath: string, content: string): Promise<void> {
    const file = await this.resolvePath(requestedPath, true)
    await fs.writeFile(file, content, 'utf8')
  }

  private async resolvePath(requestedPath: string, allowNewFile = false): Promise<string> {
    const root = this.getRoot()
    const candidate = path.resolve(requestedPath)
    if (!isPathInside(root, candidate))
      throw new Error('File access is limited to the open workspace.')

    try {
      const actual = await fs.realpath(candidate)
      if (!isPathInside(root, actual))
        throw new Error('Symlinks outside the workspace are not accessible.')
      return actual
    } catch (error) {
      if (!allowNewFile || !isNodeError(error) || error.code !== 'ENOENT') throw error
      const parent = await fs.realpath(path.dirname(candidate))
      if (!isPathInside(root, parent))
        throw new Error('File access is limited to the open workspace.', { cause: error })
      return path.join(parent, path.basename(candidate))
    }
  }
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error
}
