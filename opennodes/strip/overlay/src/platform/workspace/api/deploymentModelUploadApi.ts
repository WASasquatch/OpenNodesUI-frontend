export const deploymentModelUploadApi = { uploadModelToDeployment: async (_a0?: any, _a1?: any, _a2?: any, ..._aRest: any[]): Promise<any> => ({ ok: true as any, modelId: '' as any }), waitForDeploymentModel: async (_a0?: any, _a1?: any, _a2?: any, ..._aRest: any[]): Promise<any> => undefined, clearDeploymentModel: async (_a0?: any, _a1?: any, _a2?: any, ..._aRest: any[]): Promise<any> => false }
export type DeploymentModelOutcome = "failed" | "ready" | "gone"
export type DeploymentModelTarget = { workspaceId?: any; deploymentId?: any; [key: string]: any }
export type DeploymentModelUploadResult = any
