import { computed } from 'vue'

export const CONSENT_DIALOG_KEY: any = 'agent-consent'
export const useAgentConsent = (..._aRest: any[]) => ({ accepted: computed<boolean>(() => false), isChecking: computed<boolean>(() => false), withConsent: async (_a0?: any, _a1?: (...a: any[]) => any, _a2?: any, ..._aRest: any[]): Promise<any> => undefined, resumeAcceptAfterReload: async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined })
export type useAgentConsent = any
