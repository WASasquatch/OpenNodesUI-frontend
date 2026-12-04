import { computed } from 'vue'

export const useCustomDeploymentSetup = (..._aRest: any[]) => ({ offered: computed<boolean>(() => false), coversEveryMissingNode: computed<boolean>(() => false), setUp: (..._aRest: any[]): any => undefined })
