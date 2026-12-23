import type { PaymentServiceItemResponse } from '../../../shared/api/generated/types'
import { hasPaymentFilters, NO_PAYMENT_FILTERS } from '../components/paymentFilters'
import type { ChoiceOption, PaymentFilterValue } from '../components/paymentFilters'

/** The chips above the table; an empty list means "no limit". */
export type ServiceFilters = PaymentFilterValue

export const NO_FILTERS = NO_PAYMENT_FILTERS
export const hasFilters = hasPaymentFilters

function passes(service: PaymentServiceItemResponse, filters: ServiceFilters): boolean {
  const tagOk =
    filters.tagIds.length === 0 || service.tags.some((tag) => filters.tagIds.includes(tag.id))
  const methodOk =
    filters.methodIds.length === 0 ||
    (service.method !== null &&
      service.method !== undefined &&
      filters.methodIds.includes(service.method.id))
  const settleOk =
    filters.settleModes.length === 0 || filters.settleModes.includes(service.settleMode)

  return tagOk && methodOk && settleOk
}

export function filterServices(
  services: readonly PaymentServiceItemResponse[],
  filters: ServiceFilters,
): PaymentServiceItemResponse[] {
  return services.filter((service) => passes(service, filters))
}

/** The tags the listed services carry, once each, by name. */
export function tagOptions(services: readonly PaymentServiceItemResponse[]): ChoiceOption[] {
  const byId = new Map<string, string>()

  for (const service of services) {
    for (const tag of service.tags) {
      byId.set(tag.id, tag.name)
    }
  }

  return [...byId].map(([value, label]) => ({ value, label })).sort(byLabel)
}

/** The methods the listed services use by default, once each, by name. */
export function methodOptions(services: readonly PaymentServiceItemResponse[]): ChoiceOption[] {
  const byId = new Map<string, string>()

  for (const service of services) {
    if (service.method !== null && service.method !== undefined) {
      byId.set(service.method.id, service.method.name)
    }
  }

  return [...byId].map(([value, label]) => ({ value, label })).sort(byLabel)
}

function byLabel(left: ChoiceOption, right: ChoiceOption): number {
  return left.label.localeCompare(right.label)
}
