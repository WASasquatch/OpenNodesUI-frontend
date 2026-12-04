import { computed } from 'vue'

export const useTeamOrEnterprisePlan = (..._aRest: any[]): any => computed<any>(() => ({ valueOf: (..._aRest: any[]): any => false }))
