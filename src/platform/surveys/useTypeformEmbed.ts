import { computed, ref } from 'vue'

export const isTypeformIdValid = (_a0?: any, ..._aRest: any[]): any => false
export const useTypeformEmbed = (_a0?: any, _a1?: any, ..._aRest: any[]) => ({ typeformError: ref<boolean>(false), isValidTypeformId: computed<boolean>(() => false) })
