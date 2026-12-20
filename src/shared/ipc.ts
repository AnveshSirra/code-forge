import { z } from 'zod'

export const pathSchema = z.string().min(1).max(32_768)

export const writeFileSchema = z.object({
  path: pathSchema,
  content: z.string().max(20_000_000),
})

export const directoryEntrySchema = z.object({
  name: z.string(),
  path: pathSchema,
  isDirectory: z.boolean(),
})

export type DirectoryEntry = z.infer<typeof directoryEntrySchema>

export interface MiniIdeApi {
  openWorkspace(): Promise<string | null>
  readDirectory(path: string): Promise<DirectoryEntry[]>
  readTextFile(path: string): Promise<string>
  writeTextFile(path: string, content: string): Promise<void>
}
