import { vi } from 'vitest'

const standIn = await vi.importActual<typeof import('../workspaceApi')>('../workspaceApi')

const wrap = <T>(value: T): T =>
  typeof value === 'function' ? (vi.fn(value as (...args: any[]) => any) as T) : value

export const workspaceApi = wrap(standIn.workspaceApi)
