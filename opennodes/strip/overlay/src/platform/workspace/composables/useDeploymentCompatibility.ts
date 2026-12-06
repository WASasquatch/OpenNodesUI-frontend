import { computed } from 'vue'

export const useDeploymentCompatibility = (..._aRest: any[]) => ({ compatibility: computed<any>(() => null), markFor: (_a0?: any, ..._aRest: any[]): any => null, isChecking: computed<boolean>(() => false), failedCheckNodeTypes: computed<any>(() => null), retryPending: computed<boolean>(() => false), deploymentsThatRunIt: computed<any>(() => null) })
