import { computed } from 'vue'

export const useAskAgentAboutNodes = (..._aRest: any[]) => ({ canAskAgent: computed<boolean>(() => false), askAgentAboutNodes: async (_a0?: any, _a1?: any, _a2?: any, ..._aRest: any[]): Promise<any> => undefined })
