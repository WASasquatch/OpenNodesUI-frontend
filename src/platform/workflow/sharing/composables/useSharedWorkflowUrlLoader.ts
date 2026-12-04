export const useSharedWorkflowUrlLoader = (..._aRest: any[]) => ({ loadSharedWorkflowFromUrl: async (..._aRest: any[]): Promise<any> => "failed" })
export type SharedWorkflowUrlLoadStatus = "failed" | "cancelled" | "not-present" | "loaded" | "loaded-without-assets"
