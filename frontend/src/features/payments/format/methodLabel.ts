import type { TFunction } from 'i18next'
import type { ServiceMethodBody } from '../../../shared/api/generated/types'

/** "Przelew" or "Karta ••4242". */
export function methodLabel(
  t: TFunction,
  method: Pick<ServiceMethodBody, 'name' | 'lastFour'>,
): string {
  return method.lastFour === null || method.lastFour === undefined
    ? method.name
    : `${method.name} ${t('payments.shared.cardDigits', { lastFour: method.lastFour })}`
}
