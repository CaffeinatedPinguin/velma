import type { SettleMode } from '../../../shared/api/generated/enums'

/** The tag, method and settlement chips above a payments list; an empty list means "no limit". */
export interface PaymentFilterValue {
  readonly tagIds: readonly string[]
  readonly methodIds: readonly string[]
  readonly settleModes: readonly SettleMode[]
}

export const NO_PAYMENT_FILTERS: PaymentFilterValue = { tagIds: [], methodIds: [], settleModes: [] }

export function hasPaymentFilters(filters: PaymentFilterValue): boolean {
  return filters.tagIds.length > 0 || filters.methodIds.length > 0 || filters.settleModes.length > 0
}

export interface ChoiceOption {
  readonly value: string
  readonly label: string
}

/** The query parameters of a dashboard or statistics call; the server takes one method and one mode. */
export function filterQuery(filters: PaymentFilterValue): {
  tagId?: string[]
  methodId?: string
  settleMode?: SettleMode
} {
  const method = filters.methodIds[0]
  const mode = filters.settleModes[0]

  return {
    ...(filters.tagIds.length === 0 ? {} : { tagId: [...filters.tagIds] }),
    ...(method === undefined ? {} : { methodId: method }),
    ...(mode === undefined ? {} : { settleMode: mode }),
  }
}

/** The filters of an address: lists of texts, the settle modes narrowed to the known ones. */
export function filtersOfAddress(search: {
  readonly tags?: readonly string[] | undefined
  readonly methods?: readonly string[] | undefined
  readonly settle?: readonly string[] | undefined
}): PaymentFilterValue {
  return {
    tagIds: search.tags ?? [],
    methodIds: (search.methods ?? []).slice(0, 1),
    settleModes: (search.settle ?? [])
      .filter((mode): mode is SettleMode => mode === 'MANUAL' || mode === 'AUTO')
      .slice(0, 1),
  }
}

/** The address entries of filters; the defaults leave no trace in it. */
export function filtersToAddress(filters: PaymentFilterValue): {
  tags?: string[]
  methods?: string[]
  settle?: string[]
} {
  return {
    ...(filters.tagIds.length === 0 ? {} : { tags: [...filters.tagIds] }),
    ...(filters.methodIds.length === 0 ? {} : { methods: [...filters.methodIds] }),
    ...(filters.settleModes.length === 0 ? {} : { settle: [...filters.settleModes] }),
  }
}
