import { vi } from 'vitest'

const standIn = await vi.importActual<typeof import('../useAuthActions')>('../useAuthActions')

const wrap = <T>(value: T): T =>
  typeof value === 'function' ? (vi.fn(value as (...args: any[]) => any) as T) : value

export const localizedAuthErrorCopy = wrap(standIn.localizedAuthErrorCopy)
export const useAuthActions = wrap(standIn.useAuthActions)
