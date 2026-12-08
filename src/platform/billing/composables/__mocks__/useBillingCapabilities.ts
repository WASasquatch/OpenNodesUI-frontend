import { vi } from 'vitest'

const standIn = await vi.importActual<
  typeof import('@/platform/billing/composables/useBillingCapabilities')
>('@/platform/billing/composables/useBillingCapabilities')

export const useBillingCapabilities = vi.fn(standIn.useBillingCapabilities)
