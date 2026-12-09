import { vi } from 'vitest'

const standIn = await vi.importActual<typeof import('../useWorkspaceDialogs')>('../useWorkspaceDialogs')

const wrap = <T>(value: T): T =>
  typeof value === 'function' ? (vi.fn(value as (...args: any[]) => any) as T) : value

export const useWorkspaceDialogs = wrap(standIn.useWorkspaceDialogs)
