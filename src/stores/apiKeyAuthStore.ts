import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useApiKeyAuthStore = defineStore('apiKeyAuth', () => ({ currentUser: ref<any>(null), isAuthenticated: ref<boolean>(false), getAuthHeader: (..._aRest: any[]): any => null, storeApiKey: async (..._aRest: any[]): Promise<any> => undefined, clearStoredApiKey: async (..._aRest: any[]): Promise<any> => undefined, getApiKey: (..._aRest: any[]): any => null }))
