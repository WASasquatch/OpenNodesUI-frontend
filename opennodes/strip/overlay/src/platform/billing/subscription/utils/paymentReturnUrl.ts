export const BILLING_WEB_RETURN_PARAMS: any = [
  'billing_result',
  'billing_ref'
] as const
export const STRIPE_RETURN_PARAMS: any = [
  'payment_intent',
  'payment_intent_client_secret',
  'redirect_status'
] as const
export const stripPaymentReturnParams = (..._aRest: any[]): any => undefined
