import { vi } from 'vitest'

const standIn = await vi.importActual<typeof import('../index')>('../index')

const wrap = <T>(value: T): T =>
  typeof value === 'function' ? (vi.fn(value as (...args: any[]) => any) as T) : value

export const setTelemetryRegistry = wrap(standIn.setTelemetryRegistry)
export const useTelemetry = wrap(standIn.useTelemetry)
