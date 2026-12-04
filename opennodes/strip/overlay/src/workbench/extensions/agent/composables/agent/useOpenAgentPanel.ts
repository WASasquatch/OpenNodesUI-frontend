import { ref } from 'vue'

export const useOpenAgentPanel = (_a0?: any, ..._aRest: any[]) => ({ enabled: ref<boolean>(false), isOpening: ref<boolean>(false), open: async (_a0?: any, _a1?: (...a: any[]) => any, ..._aRest: any[]): Promise<any> => false })
