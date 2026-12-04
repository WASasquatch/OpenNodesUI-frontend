export const abortEnd = (_a0?: any, ..._aRest: any[]): any => "answered"
export const clearStatusRetryBudget = (..._aRest: any[]): any => undefined
export const endForStop = (_a0?: any, ..._aRest: any[]): any => "answered"
export const trackStatusRetry = (_a0?: any, ..._aRest: any[]): any => undefined
export type StatusRetryEnd = "answered" | "attempts_spent" | "retry_after_too_long" | "timeout" | "network" | "cancelled"
