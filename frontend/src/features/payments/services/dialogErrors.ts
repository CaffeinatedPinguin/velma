import type { TFunction } from 'i18next'
import { toApiException } from '../../../shared/api'

/** The sentence for a failed call: the text of its error code, or the generic one. */
export function errorText(t: TFunction, error: unknown): string {
  const { code } = toApiException(error)

  return t(`payments.error.${code}`, { defaultValue: t('payments.services.dialog.failed') })
}
