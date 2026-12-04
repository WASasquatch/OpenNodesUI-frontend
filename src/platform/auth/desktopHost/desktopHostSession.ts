import { computed, ref } from 'vue'

export const canDesktopHostIssueBillingHandoff = (..._aRest: any[]): any => false
export const canDesktopHostSwitchWorkspace = (..._aRest: any[]): any => false
export const desktopHostPartnerNodeToken = async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined
export const desktopHostReportsSignInFailures = (..._aRest: any[]): any => false
export const desktopHostSessionRevision = (..._aRest: any[]): any => 0
export const desktopHostTokenRecoveries: any = ref<number>(0)
export const desktopHostUser: any = computed<any>(() => null)
export const desktopHostWorkspaceToken = async (_a0?: any, ..._aRest: any[]): Promise<any> => undefined
export const isDesktopHostSessionActive = (..._aRest: any[]): any => false
export const isDesktopHostSignedIn = (..._aRest: any[]): any => false
export const issueDesktopHostBillingHandoff = async (_a0?: any, _a1?: any, _a2?: any, _a3?: any, ..._aRest: any[]): Promise<any> => ({ status: "issued" as any, entryUrl: '' as any })
export const requestDesktopHostSignIn = async (..._aRest: any[]): Promise<any> => false
export const requestDesktopHostSignOut = async (..._aRest: any[]): Promise<any> => false
export const requestDesktopHostWorkspaceSwitch = async (_a0?: any, ..._aRest: any[]): Promise<any> => false
export const startDesktopHostSession = async (_a0?: any, _a1?: any, ..._aRest: any[]): Promise<any> => undefined
export const stopDesktopHostSession = (..._aRest: any[]): any => undefined
