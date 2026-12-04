export const classifyWebSessionFailure = (_a0?: any, _a1?: any, ..._aRest: any[]) => ({ status: "error" as any, code: "NO_SESSION" as any, retryable: false as any, httpStatus: undefined as any, serverCode: undefined as any, organizationId: undefined as any })
export type WebSession = { user?: any; csrfToken?: any; expiresAt?: any; absoluteExpiresAt?: any; [key: string]: any }
export type WebSessionErrorCode = "NO_SESSION" | "SESSION_EXPIRED" | "SESSION_REVOKED" | "CSRF_STALE" | "IDENTITY_CHANGED" | "WORKSPACE_ACCESS_DENIED" | "SESSION_REQUEST_REFUSED" | "SSO_REQUIRED" | "SESSION_UNAVAILABLE"
