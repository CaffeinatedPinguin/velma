import type { PaymentServiceItemResponse } from '../../../shared/api/generated/types'
import type { SettleMode } from './model'

/** The chips above the table; an empty list means "no limit". */
export interface ServiceFilters {
  readonly tagIds: readonly string[]
  readonly methodIds: readonly string[]
  readonly settleModes: readonly SettleMode[]
}

export const NO_FILTERS: ServiceFilters = { tagIds: [], methodIds: [], settleModes: [] }

export function hasFilters(filters: ServiceFilters): boolean {
  return filters.tagIds.length > 0 || filters.methodIds.length > 0 || filters.settleModes.length > 0
}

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

export interface ChoiceOption {
  readonly value: string
  readonly label: string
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
