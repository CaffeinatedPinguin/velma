import type { TFunction } from 'i18next'
import type { PaymentMethodResponse, ServiceMethodBody } from '../../../shared/api/generated/types'
import { methodLabel } from '../format/methodLabel'

export interface Choice {
  readonly value: string
  readonly label: string
}

export interface ChoiceOptions {
  /** A service cannot default to a single-use card; a payment can be paid with one. */
  readonly excludeSingleUse: boolean
  /** The method the record has now; it stays selectable for it even when retired. */
  readonly current: ServiceMethodBody | null
}

/** The active methods as choices, plus the method the record already has even if retired. */
export function methodChoices(
  t: TFunction,
  methods: readonly PaymentMethodResponse[],
  { excludeSingleUse, current }: ChoiceOptions,
): Choice[] {
  const choices = methods
    .filter((method) => !(excludeSingleUse && method.singleUse))
    .map((method) => ({ value: method.id, label: methodLabel(t, method) }))

  if (current !== null && !choices.some((choice) => choice.value === current.id)) {
    const name = current.retired
      ? t('payments.shared.methodRetired', { name: methodLabel(t, current) })
      : methodLabel(t, current)

    choices.push({ value: current.id, label: name })
  }

  return choices
}
