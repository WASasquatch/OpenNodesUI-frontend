export const COMFY_CLIENT: any = ''
export const createRequestAuthorizer = (_a0?: any, ..._aRest: any[]): any => async (_a0?: any, _a1?: any, ..._aRest: any[]) => ({ headers: {  }, credentials: undefined as any })
export type RequestAuthorizer = (...args: any[]) => Promise<{ headers: Record<string, string>; credentials?: RequestCredentials }>
