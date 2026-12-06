import { ref } from 'vue'

export const AskAgentPortKey: any = Symbol('askAgentPort')
export const useAskAgentPort = (..._aRest: any[]) => ({ canAskAgent: ref<boolean>(false), askAgentAboutIssues: async (_a0?: any, _a1?: any, ..._aRest: any[]): Promise<any> => undefined })
export type AgentErrorReport = any
export type AskAgentOptions = { beforeAttach?: any; report?: any; [key: string]: any }
export type AskAgentPort = { canAskAgent?: any; askAgentAboutIssues?: any; [key: string]: any }
