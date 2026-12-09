import { vi } from 'vitest'

const standIn = await vi.importActual<typeof import('../useSubscriptionDialog')>('../useSubscriptionDialog')

const wrap = <T>(value: T): T =>
  typeof value === 'function' ? (vi.fn(value as (...args: any[]) => any) as T) : value

export const useSubscriptionDialog = wrap(standIn.useSubscriptionDialog)
