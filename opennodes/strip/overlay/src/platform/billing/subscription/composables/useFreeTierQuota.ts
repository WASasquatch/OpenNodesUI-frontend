import { computed, ref } from 'vue'

export const useFreeTierQuota = (..._aRest: any[]) => ({ available: ref<number>(0), freeTierExecutionPermitted: computed<boolean>(() => false), hasInvalidNodes: computed<boolean>(() => false), maxAvailable: ref<number>(0), quotaEnabled: computed<boolean>(() => false), trackRun: (..._aRest: any[]): any => undefined })
