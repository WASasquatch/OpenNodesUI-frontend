export class SessionTokenError extends Error {
  [key: string]: any
  constructor(...args: any[]) {
    super(typeof args[0] === 'string' ? args[0] : '')
    this.name = "SessionTokenError"
  }
}
export type SessionTokenResult = any
