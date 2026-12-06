export const KEPT_BUILD_KEY: any = 'Comfy.Deployment.FollowedBuild'
export const buildRowProgress = (_a0?: any, _a1?: any, ..._aRest: any[]) => ({ percent: 0 as any, minutesLeft: null as any, deploying: false as any })
export const isInFlight = (_a0?: any, ..._aRest: any[]): any => false
export const isStale = (_a0?: any, _a1?: any, ..._aRest: any[]): any => false
export type FollowedBuild = { kind?: any; buildId?: any; deploymentId?: any; deploymentName?: any; buildName?: any; models?: any; releaseId?: any; version?: any; previousReleaseId?: any; previousVersion?: any; stage?: any; progress?: any; startedAt?: any; adopted?: any; accountId?: any; workspaceId?: any; [key: string]: any }
