import { useState } from 'react'
import type { DirectoryEntry } from '@shared/ipc'
import { useWorkbenchStore } from './store'

interface FileTreeProps {
  entries: DirectoryEntry[]
  depth?: number
}

export function FileTree({ entries, depth = 0 }: FileTreeProps) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set())
  const directoryEntries = useWorkbenchStore((state) => state.directoryEntries)
  const loadDirectory = useWorkbenchStore((state) => state.loadDirectory)
  const openFile = useWorkbenchStore((state) => state.openFile)

  async function activate(entry: DirectoryEntry): Promise<void> {
    if (entry.isDirectory) {
      if (!directoryEntries.has(entry.path)) await loadDirectory(entry.path)
      setExpanded((previous) => {
        const next = new Set(previous)
        if (next.has(entry.path)) next.delete(entry.path)
        else next.add(entry.path)
        return next
      })
      return
    }
    await openFile(entry.path, entry.name)
  }

  return (
    <ul className="file-tree" role="tree">
      {entries.map((entry) => (
        <li
          key={entry.path}
          role="treeitem"
          aria-expanded={entry.isDirectory ? expanded.has(entry.path) : undefined}
        >
          <button
            className="tree-row"
            style={{ paddingLeft: 8 + depth * 14 }}
            onClick={() => void activate(entry)}
            title={entry.path}
          >
            <span className="tree-icon" aria-hidden="true">
              {entry.isDirectory ? (expanded.has(entry.path) ? '▾' : '▸') : '·'}
            </span>
            <span>{entry.name}</span>
          </button>
          {entry.isDirectory && expanded.has(entry.path) && directoryEntries.has(entry.path) && (
            <FileTree entries={directoryEntries.get(entry.path) ?? []} depth={depth + 1} />
          )}
        </li>
      ))}
    </ul>
  )
}
