import { ref } from 'vue'

export const localizedAuthErrorCopy = (..._aRest: any[]) => ({ generic: '' as any, signupBlocked: '' as any })
export const useAuthActions = (..._aRest: any[]) => ({ logout: async (..._aRest: any[]): Promise<any> => undefined, sendPasswordReset: async (..._aRest: any[]): Promise<any> => undefined, signInWithGoogle: async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined, signInWithGithub: async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined, signInWithEmail: async (..._aRest: any[]): Promise<any> => undefined, signUpWithEmail: async (..._aRest: any[]): Promise<any> => undefined, accessError: ref<boolean>(false), reportError: (_a0?: any, ..._aRest: any[]): any => undefined })
