import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useDeploymentStartStore = defineStore('deploymentStart', () => ({ starts: ref<any>(new Map()), start: async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined, lastStartAskedAt: (_a0?: any, ..._aRest: any[]): any => null, onBudgetRefused: (_a0?: (...a: any[]) => any, ..._aRest: any[]) => ({ off: (..._aRest: any[]): any => undefined }) }))
