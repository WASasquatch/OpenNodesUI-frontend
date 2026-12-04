import { computed } from 'vue'

export const deploymentModelsRequest = (_a0?: any, _a1?: any, ..._aRest: any[]) => ({ step: "nodes" as any, startAtNodes: undefined as any, deploymentId: undefined as any, handsOverWorkflow: undefined as any, releaseId: undefined as any, version: undefined as any })
export const preinstallRequest = (_a0?: any, ..._aRest: any[]) => ({ step: "nodes" as any, startAtNodes: undefined as any, deploymentId: undefined as any, handsOverWorkflow: undefined as any, releaseId: undefined as any, version: undefined as any })
export const useDeploymentModelsFrame = (..._aRest: any[]) => ({ bootDeploymentId: computed<undefined | string>(() => undefined), addModels: (..._aRest: any[]): any => false })
export type useDeploymentModelsFrame = any
