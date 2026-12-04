export const bootCloudIdentity = async (..._aRest: any[]): Promise<any> => undefined
export const cloudSignIn = async (..._args: any[]): Promise<any> => 'signed_out'
export type CloudSignIn = "pending" | "signed_in" | "signed_out"
