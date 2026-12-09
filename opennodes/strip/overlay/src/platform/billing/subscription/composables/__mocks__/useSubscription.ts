import { vi } from 'vitest'

const standIn = await vi.importActual<typeof import('../useSubscription')>('../useSubscription')

const wrap = <T>(value: T): T =>
  typeof value === 'function' ? (vi.fn(value as (...args: any[]) => any) as T) : value

export const useSubscription = wrap(standIn.useSubscription)
