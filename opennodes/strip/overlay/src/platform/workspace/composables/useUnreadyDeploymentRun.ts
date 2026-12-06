import { computed } from 'vue'

export const useUnreadyDeploymentRun = (..._aRest: any[]) => ({ isSwitcherOnScreen: computed<boolean>(() => false), unreadyReason: computed<null | "failed" | "starting" | "stopped" | "notReady">(() => null), openSwitcherInsteadOfRun: async (_a0?: (...a: any[]) => any, ..._aRest: any[]): Promise<any> => false })
export type UnreadyDeploymentReason = "failed" | "starting" | "stopped" | "notReady"
