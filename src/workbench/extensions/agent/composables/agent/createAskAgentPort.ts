import { ref } from 'vue'

export const createAskAgentPort = (..._aRest: any[]) => ({ canAskAgent: ref<boolean>(false), askAgentAboutIssues: async (_a0?: any, _a1?: any, ..._aRest: any[]): Promise<any> => undefined })
