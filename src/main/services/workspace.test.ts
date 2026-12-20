import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { isPathInside, WorkspaceService } from './workspace'

const temporaryDirectories: string[] = []

async function createTempDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'mini-ide-test-'))
  temporaryDirectories.push(directory)
  return directory
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

describe('isPathInside', () => {
  it('accepts the root and paths nested under it', () => {
    expect(isPathInside(path.resolve('/work'), path.resolve('/work'))).toBe(true)
    expect(isPathInside(path.resolve('/work'), path.resolve('/work/src/file.ts'))).toBe(true)
  })

  it('rejects sibling prefixes and parent traversal', () => {
    expect(isPathInside(path.resolve('/work'), path.resolve('/workspace/file.ts'))).toBe(false)
    expect(isPathInside(path.resolve('/work'), path.resolve('/outside/file.ts'))).toBe(false)
  })
})

describe('WorkspaceService', () => {
  it('requires an opened workspace and accepts only directories as its root', async () => {
    const root = await createTempDirectory()
    const file = path.join(root, 'file.txt')
    await writeFile(file, 'contents')
    const service = new WorkspaceService()
    expect(() => service.getRoot()).toThrow('Open a workspace')
    await expect(service.setRoot(file)).rejects.toThrow('must be a directory')
    expect(await service.setRoot(root)).toBe(root)
    expect(service.getRoot()).toBe(root)
  })

  it('reads and writes text files only within the selected workspace', async () => {
    const root = await createTempDirectory()
    const outside = await createTempDirectory()
    const file = path.join(root, 'hello.ts')
    const outsideFile = path.join(outside, 'secret.txt')
    await writeFile(file, 'export const greeting = "hello"\n')
    await writeFile(outsideFile, 'secret')

    const service = new WorkspaceService()
    await service.setRoot(root)
    expect(await service.readTextFile(file)).toContain('greeting')
    await service.writeTextFile(file, 'updated')
    expect(await readFile(file, 'utf8')).toBe('updated')
    const newFile = path.join(root, 'created.txt')
    await service.writeTextFile(newFile, 'created')
    expect(await readFile(newFile, 'utf8')).toBe('created')
    await expect(service.readTextFile(outsideFile)).rejects.toThrow('limited to the open workspace')
    await expect(service.readTextFile(path.join(root, 'missing.txt'))).rejects.toThrow()
    await expect(
      service.writeTextFile(path.join(root, 'missing-directory', 'file.txt'), 'no parent'),
    ).rejects.toThrow()
    await expect(service.readTextFile(root)).rejects.toThrow('not a file')
  })

  it('rejects text files larger than the safe editor limit', async () => {
    const root = await createTempDirectory()
    const file = path.join(root, 'large.txt')
    await writeFile(file, Buffer.alloc(5 * 1024 * 1024 + 1))
    const service = new WorkspaceService()
    await service.setRoot(root)
    await expect(service.readTextFile(file)).rejects.toThrow('larger than 5 MB')
  })

  it.skipIf(process.platform === 'win32')(
    'rejects a symlink that escapes the selected workspace',
    async () => {
      const root = await createTempDirectory()
      const outside = await createTempDirectory()
      const target = path.join(outside, 'secret.txt')
      await writeFile(target, 'secret')
      await symlink(target, path.join(root, 'linked.txt'))

      const service = new WorkspaceService()
      await service.setRoot(root)
      await expect(service.readTextFile(path.join(root, 'linked.txt'))).rejects.toThrow(
        'Symlinks outside',
      )
    },
  )

  it('lists workspace entries lazily and hides dependency metadata directories', async () => {
    const root = await createTempDirectory()
    await mkdir(path.join(root, 'src'))
    await mkdir(path.join(root, 'node_modules'))
    await writeFile(path.join(root, 'README.md'), 'readme')

    const service = new WorkspaceService()
    await service.setRoot(root)
    const entries = await service.readDirectory(root)
    expect(entries.map((entry) => entry.name)).toEqual(['src', 'README.md'])
  })
})
