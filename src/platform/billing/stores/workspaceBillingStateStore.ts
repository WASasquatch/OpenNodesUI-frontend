import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useWorkspaceBillingStateStore = defineStore('workspaceBillingState', () => ({ activeSummary: ref<any>(null), isWorkspaceSubscribed: ref<boolean>(false), getSummary: (_a0?: any, ..._aRest: any[]) => ({ isSubscribed: false as any, subscriptionPlan: null as any, subscriptionTier: null as any }), updateSummary: (_a0?: any, _a1?: any, ..._aRest: any[]): any => undefined }))
