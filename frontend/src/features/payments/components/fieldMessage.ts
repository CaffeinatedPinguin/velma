import type { TFunction } from 'i18next'

interface FieldMessageInput {
  readonly t: TFunction
  /** The text scope of the form: `<scope>.<rule>` and `<scope>.server` are its texts. */
  readonly scope: string
  /** The client rule that failed, or null. */
  readonly rule: string | null
  /** Whether the client rule may show yet (the field was left or a save was tried). */
  readonly shown: boolean
  /** The error code the server put on the field, if any. */
  readonly serverCode: string | undefined
}

/**
 * The message under a form field: a client rule once it may show, otherwise the
 * text of the server's error code, otherwise the generic line of the form.
 */
export function fieldMessage({
  t,
  scope,
  rule,
  shown,
  serverCode,
}: FieldMessageInput): string | undefined {
  if (rule !== null && shown) {
    return t(`${scope}.${rule}`)
  }

  if (serverCode === undefined) {
    return undefined
  }

  return t(`payments.error.${serverCode}`, { defaultValue: t(`${scope}.server`) })
}
