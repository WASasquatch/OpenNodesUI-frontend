import { computed } from 'vue'

export const useSurveyFeatureTracking = (_a0?: any, ..._aRest: any[]) => ({ trackFeatureUsed: (..._aRest: any[]): any => undefined, useCount: computed<number>(() => 0) })
