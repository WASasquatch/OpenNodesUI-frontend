import { computed } from 'vue'

export const nodeSearchAgentContext = (_a0?: any, _a1?: any, _a2?: any, ..._aRest: any[]) => ({ scope: undefined as any, count: 0 as any, problems: [] as any[], label: '' as any, severity: undefined as any, workflowName: undefined as any, workflowPath: undefined as any, packId: undefined as any, reason: undefined as any, entryPoint: undefined as any, prefersAlternative: undefined as any })
export const nodeSearchRowKeys = (_a0?: any, ..._aRest: any[]) => ({ label: '' as any, description: '' as any })
export const useCanInstallNodePacks = (..._aRest: any[]): any => computed<boolean>(() => false)
