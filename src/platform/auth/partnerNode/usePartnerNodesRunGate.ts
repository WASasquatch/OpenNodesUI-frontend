import { computed } from 'vue'

export const partnerRunGateBlocksAutoQueue = (..._aRest: any[]): any => false
export const usePartnerNodesRunGate = (..._aRest: any[]) => ({ gate: computed<"none" | "sign-in">(() => "none"), partnerNodes: computed<any[]>(() => [] as any[]) })
