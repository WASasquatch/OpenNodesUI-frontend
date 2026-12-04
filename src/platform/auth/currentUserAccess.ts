import { computed } from 'vue'

export const provideCurrentUser = (_a0?: (...a: any[]) => any, ..._aRest: any[]): any => undefined
export const useCurrentUserAccess = (..._aRest: any[]) => ({ userEmail: computed<undefined | null | string>(() => undefined), isApiKeyLogin: computed<boolean>(() => false), isLoggedIn: computed<boolean>(() => false), resolvedUserInfo: computed<any>(() => null) })
