import Editor from '@monaco-editor/react'
import { useEffect } from 'react'
import { FileTree } from './FileTree'
import { useWorkbenchStore } from './store'

export function App() {
  const workspacePath = useWorkbenchStore((state) => state.workspacePath)
  const directoryEntries = useWorkbenchStore((state) => state.directoryEntries)
  const openFiles = useWorkbenchStore((state) => state.openFiles)
  const activeFilePath = useWorkbenchStore((state) => state.activeFilePath)
  const statusMessage = useWorkbenchStore((state) => state.statusMessage)
  const openWorkspace = useWorkbenchStore((state) => state.openWorkspace)
  const setFileContent = useWorkbenchStore((state) => state.setFileContent)
  const saveFile = useWorkbenchStore((state) => state.saveFile)
  const activateFile = useWorkbenchStore((state) => state.activateFile)
  const closeFile = useWorkbenchStore((state) => state.closeFile)
  const activeFile = openFiles.find((file) => file.path === activeFilePath)
  const rootEntries = workspacePath ? (directoryEntries.get(workspacePath) ?? []) : []

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (activeFilePath) void saveFile(activeFilePath)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeFilePath, saveFile])

  return (
    <div className="ide-shell">
      <header className="titlebar" aria-label="Mini IDE">
        <span className="app-mark">M</span>
        <span>{workspacePath ? workspacePath.split(/[\\/]/).at(-1) : 'Mini IDE'}</span>
      </header>
      <div className="workbench">
        <nav className="activity-bar" aria-label="Activity bar">
          <button className="activity-button selected" aria-label="Explorer" title="Explorer">
            ▦
          </button>
          <button className="activity-button" aria-label="Search" title="Search (coming in M1)">
            ⌕
          </button>
          <button
            className="activity-button"
            aria-label="Source Control"
            title="Source Control (coming in M4)"
          >
            ⑂
          </button>
        </nav>
        <aside className="sidebar" aria-label="Workspace explorer">
          <div className="panel-title">EXPLORER</div>
          <button className="workspace-picker" onClick={() => void openWorkspace()}>
            <span>{workspacePath?.split(/[\\/]/).at(-1) ?? 'Open Folder'}</span>
            <span aria-hidden="true">⌄</span>
          </button>
          {workspacePath ? (
            <FileTree entries={rootEntries} />
          ) : (
            <div className="sidebar-empty">
              <p>No folder opened.</p>
              <button onClick={() => void openWorkspace()}>Open Folder</button>
            </div>
          )}
        </aside>
        <main className="editor-area">
          <div className="tabs" role="tablist" aria-label="Open files">
            {openFiles.map((file) => {
              const dirty = file.content !== file.savedContent
              return (
                <div
                  className={`tab${activeFilePath === file.path ? ' active' : ''}`}
                  key={file.path}
                  role="presentation"
                >
                  <button
                    className="tab-label"
                    role="tab"
                    aria-selected={activeFilePath === file.path}
                    onClick={() => activateFile(file.path)}
                    title={file.path}
                  >
                    {file.name}
                    {dirty && (
                      <span className="dirty-dot" aria-label="Unsaved changes">
                        ●
                      </span>
                    )}
                  </button>
                  <button
                    className="tab-close"
                    aria-label={`Close ${file.name}`}
                    onClick={() => closeFile(file.path)}
                  >
                    ×
                  </button>
                </div>
              )
            })}
          </div>
          {activeFile ? (
            <Editor
              height="100%"
              path={activeFile.path}
              language={languageFor(activeFile.name)}
              value={activeFile.content}
              theme="vs-dark"
              onChange={(value) => setFileContent(activeFile.path, value ?? '')}
              options={{
                automaticLayout: true,
                fontSize: 14,
                minimap: { enabled: true },
                scrollBeyondLastLine: false,
                tabSize: 2,
              }}
            />
          ) : (
            <div className="welcome">
              <div className="welcome-mark">M</div>
              <h1>Mini IDE</h1>
              <p>Open a folder, then select a file to start editing.</p>
              <button onClick={() => void openWorkspace()}>Open Folder</button>
              <span className="shortcut-hint">Save: Ctrl+S / Cmd+S</span>
            </div>
          )}
        </main>
      </div>
      <footer className="statusbar">
        <span className="status-brand">● Mini IDE</span>
        <span className="status-message" title={statusMessage}>
          {statusMessage}
        </span>
        {activeFile && <span>{languageFor(activeFile.name)}</span>}
      </footer>
    </div>
  )
}

function languageFor(fileName: string): string {
  const extension = fileName.split('.').pop()?.toLowerCase()
  const languages: Record<string, string> = {
    c: 'c',
    cc: 'cpp',
    cpp: 'cpp',
    css: 'css',
    go: 'go',
    html: 'html',
    java: 'java',
    js: 'javascript',
    json: 'json',
    jsx: 'javascript',
    md: 'markdown',
    py: 'python',
    rs: 'rust',
    scss: 'scss',
    ts: 'typescript',
    tsx: 'typescript',
    xml: 'xml',
    yaml: 'yaml',
    yml: 'yaml',
  }
  return extension ? (languages[extension] ?? 'plaintext') : 'plaintext'
}
