import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useCloudWorkflowCheckStore = defineStore('cloudWorkflowCheck', () => ({ state: ref<any>({ phase: 'idle' }), isSwitchedOffOnCloud: ref<boolean>(false), invalidate: (..._aRest: any[]): any => undefined, check: async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined, bindWorkflowRevision: (..._aRest: any[]): any => (..._aRest: any[]): any => false, rememberConfirmedUploads: (_a0?: any, ..._aRest: any[]): any => undefined }))
