import type { MiniIdeApi } from './ipc'

declare global {
  interface Window {
    miniIde: MiniIdeApi
  }
}

export {}
