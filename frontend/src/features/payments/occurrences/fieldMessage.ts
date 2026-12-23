import type { TFunction } from 'i18next'
import type { ShownFields } from './useShownFields'

/**
 * The message under a field: a client rule once the field was left or a save was
 * tried, otherwise what the server said (its text by code, else a generic line).
 */
export function fieldMessage(
  t: TFunction,
  area: 'settle' | 'correct' | 'form',
  field: string,
  rule: string | null,
  shown: ShownFields,
  serverCode: string | undefined,
): string | undefined {
  if (rule !== null && shown.isShown(field)) {
    return t(`payments.occurrences.${area}.error.${rule}`)
  }
  if (serverCode === undefined) {
    return undefined
  }
  return t(`payments.error.${serverCode}`, {
    defaultValue: t(`payments.occurrences.${area}.error.server`),
  })
}
