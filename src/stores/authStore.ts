import { ref } from 'vue'
import { defineStore } from 'pinia'

export class AuthStoreError extends Error {
  [key: string]: any
  constructor(...args: any[]) {
    super(typeof args[0] === 'string' ? args[0] : '')
    this.name = "AuthStoreError"
  }
}
export const NO_PERSONAL_WORKSPACE: any = 'no_personal_workspace'
export class SsoRequiredAuthError extends Error {
  [key: string]: any
  constructor(...args: any[]) {
    super(typeof args[0] === 'string' ? args[0] : '')
    this.name = "SsoRequiredAuthError"
  }
}
export const useAuthStore = defineStore('auth', () => ({ loading: ref<boolean>(false), currentUser: ref<any>(null), isInitialized: ref<boolean>(true), tokenRefreshTrigger: ref<number>(0), isAuthenticated: ref<boolean>(false), sessionUser: ref<any>(undefined), hasPersonalWorkspace: ref<boolean>(false), sessionOnlyUser: ref<any>(undefined), signedInWithSso: ref<boolean>(false), userEmail: ref<undefined | null | string>(undefined), userId: ref<undefined | string>(undefined), getIdToken: async (..._aRest: any[]): Promise<any> => undefined, createCustomer: async (_a0?: any, _a1?: any, ..._aRest: any[]) => ({ createdAt: undefined as any, email: undefined as any, has_fund: undefined as any, id: '' as any, is_admin: undefined as any, metronome_id: undefined as any, name: undefined as any, stripe_id: undefined as any, subscription_tier: undefined as any, updatedAt: undefined as any }), login: async (_a0?: any, _a1?: any, ..._aRest: any[]): Promise<any> => undefined, register: async (_a0?: any, _a1?: any, _a2?: any, ..._aRest: any[]): Promise<any> => undefined, logout: async (..._aRest: any[]): Promise<any> => undefined, getFreshIdToken: async (..._aRest: any[]): Promise<any> => undefined, loginWithGoogle: async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined, loginWithGithub: async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined, sendPasswordReset: async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined, updatePassword: async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined, getAuthHeader: async (..._aRest: any[]): Promise<any> => null, getAuthHeaderOrThrow: async (..._aRest: any[]): Promise<any> => ({ Authorization: '' as any }), getFirebaseAuthHeader: async (..._aRest: any[]): Promise<any> => null, getFirebaseAuthHeaderOrThrow: async (..._aRest: any[]): Promise<any> => ({ Authorization: '' as any }), getUserAuthHeader: async (..._aRest: any[]): Promise<any> => null, currentUserIdentity: (..._aRest: any[]): any => null, getWorkspaceAuthContext: async (_a0?: any, ..._aRest: any[]) => ({ headers: null as any, workspaceId: undefined as any }), getWorkspaceAuthHeader: async (..._aRest: any[]): Promise<any> => null, getWorkspaceAuthHeaderOrThrow: async (..._aRest: any[]): Promise<any> => ({ Authorization: '' as any }), getAuthToken: async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined, getWorkspaceAuthToken: async (..._aRest: any[]): Promise<any> => undefined, getWorkspaceAuthTokenOrThrow: async (..._aRest: any[]): Promise<any> => '', notifyTokenRefreshed: (..._aRest: any[]): any => undefined }))
