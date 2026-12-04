import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useLocalBillingWebFlagStore = defineStore('localBillingWebFlag', () => ({ enabled: ref<boolean>(false) }))
