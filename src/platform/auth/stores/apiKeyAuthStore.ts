import { ref } from 'vue'
import { defineStore } from 'pinia'

export const useApiKeyAuthStore = defineStore('apiKeyAuth', () => ({ currentUser: ref<any>(null), isAuthenticated: ref<boolean>(false), storeApiKey: async (..._aRest: any[]): Promise<any> => undefined, clearStoredApiKey: async (..._aRest: any[]): Promise<any> => undefined, getAuthHeader: (..._aRest: any[]): any => null, getApiKey: (..._aRest: any[]): any => null, whenValidated: async (..._aRest: any[]): Promise<any> => undefined }))
