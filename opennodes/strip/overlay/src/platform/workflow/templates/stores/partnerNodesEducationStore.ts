import { ref } from 'vue'
import { defineStore } from 'pinia'

export const usePartnerNodesEducationStore = defineStore('partnerNodesEducation', () => ({ requestedForWorkflowKey: ref<undefined | string>(undefined), isCardRequested: ref<boolean>(false), requestCard: (_a0?: any, ..._aRest: any[]): any => undefined, retireCard: (..._aRest: any[]): any => undefined, dismissCard: (..._aRest: any[]): any => undefined }))
