import { _electron as electron, expect, test } from '@playwright/test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

test('opens a workspace file, edits it in Monaco, and saves it', async () => {
  const workspace = await mkdtemp(path.join(os.tmpdir(), 'mini-ide-e2e-'))
  const file = path.join(workspace, 'sample.ts')
  await writeFile(file, 'export const original = true\n')
  const electronApp = await electron.launch({
    args: [path.resolve('.')],
    env: {
      ...process.env,
      MINI_IDE_E2E: '1',
      MINI_IDE_E2E_WORKSPACE: workspace,
    },
  })

  try {
    const page = await electronApp.firstWindow()
    page.on('console', (message) => console.log(`[renderer:${message.type()}] ${message.text()}`))
    page.on('pageerror', (error) => console.error(`[renderer:error] ${error.message}`))
    await expect(page.getByRole('button', { name: 'Open Folder' }).first()).toBeVisible()
    expect(await page.evaluate(() => typeof window.miniIde)).toBe('object')
    await page.getByRole('button', { name: 'Open Folder' }).first().click()
    await page.getByRole('button', { name: 'sample.ts' }).click()

    const editor = page.locator('.monaco-editor textarea').first()
    await expect(editor).toBeVisible()
    await editor.focus()
    await page.keyboard.press('Control+A')
    await page.keyboard.type('export const savedByMiniIde = true')
    await page.keyboard.press('Control+S')

    await expect.poll(() => readFile(file, 'utf8')).toBe('export const savedByMiniIde = true')
    await expect(page.getByRole('tab', { name: /sample\.ts/ })).toBeVisible()
  } finally {
    await electronApp.close()
    await rm(workspace, { recursive: true, force: true })
  }
})
