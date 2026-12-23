import type { TFunction } from 'i18next'
import { methodLabel } from './format'
import type { PaymentMethodResponse, ServiceMethodBody } from '../../../shared/api/generated/types'

export interface Choice {
  readonly value: string
  readonly label: string
}

/** The active methods, without single-use cards, plus this service's own method even if retired. */
export function methodChoices(
  t: TFunction,
  methods: readonly PaymentMethodResponse[],
  current: ServiceMethodBody | null,
): Choice[] {
  const choices = methods
    .filter((method) => !method.singleUse)
    .map((method) => ({ value: method.id, label: methodLabel(t, method) }))
  if (current !== null && !choices.some((choice) => choice.value === current.id)) {
    const name = current.retired
      ? t('payments.services.field.methodRetired', { name: methodLabel(t, current) })
      : methodLabel(t, current)
    choices.push({ value: current.id, label: name })
  }
  return choices
}
