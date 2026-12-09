import { vi } from 'vitest'

const standIn = await vi.importActual<typeof import('../useCloudNotificationDialog')>('../useCloudNotificationDialog')

const wrap = <T>(value: T): T =>
  typeof value === 'function' ? (vi.fn(value as (...args: any[]) => any) as T) : value

export const useCloudNotificationDialog = wrap(standIn.useCloudNotificationDialog)
