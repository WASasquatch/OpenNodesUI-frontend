export const redactTelemetryError = (...args: any[]) => args[0] instanceof Error ? args[0] : new Error(String(args[0]))
export const redactTelemetryUrls = (...args: any[]) => args[0]
