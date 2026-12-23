import type { TFunction } from 'i18next'
import { fieldMessage } from '../components/fieldMessage'
import type { FormField, ServerFieldErrors } from './failures'
import type { ShownFields } from '../../../shared/ui'

/** The forms of this area; each has its own error texts under `payments.occurrences.<area>.error`. */
export const FormArea = {
  SETTLE: 'settle',
  CORRECT: 'correct',
  PAYMENT: 'form',
} as const
export type FormArea = (typeof FormArea)[keyof typeof FormArea]

const SCOPE_OF = (area: FormArea): string => `payments.occurrences.${area}.error`

/** The text of a server error code, or a generic line of the form. */
export function serverMessage(
  t: TFunction,
  area: FormArea,
  code: string | undefined,
): string | undefined {
  return fieldMessage({ t, scope: SCOPE_OF(area), rule: null, shown: false, serverCode: code })
}

/** What a text field needs: its value, its message and its handlers. */
export interface FieldBinding {
  readonly value: string
  readonly error: string | undefined
  readonly onChange: (value: string) => void
  readonly onBlur: () => void
}

interface BindModel<Key extends string> {
  readonly draft: Record<Key, string>
  readonly shown: ShownFields
  readonly serverErrors: ServerFieldErrors
  readonly change: (patch: Partial<Record<Key, string>>) => void
}

interface FieldSpec<Key extends string> {
  readonly key: Key
  readonly field: FormField
  /** The client rule that failed, or null. */
  readonly rule?: string | null
}

/**
 * Builds the binding of a text field of a draft. A client rule shows once the
 * field was left or a save was tried; otherwise the server's text of its code
 * (or a generic line) shows.
 */
export function makeBinder<Key extends string>(
  t: TFunction,
  area: FormArea,
  model: BindModel<Key>,
): (spec: FieldSpec<Key>) => FieldBinding {
  return ({ key, field, rule = null }) => {
    const error = fieldMessage({
      t,
      scope: SCOPE_OF(area),
      rule,
      shown: model.shown.isShown(field),
      serverCode: model.serverErrors[field],
    })

    return {
      value: model.draft[key],
      error,
      onChange: (value) => {
        const patch: Partial<Record<Key, string>> = {}

        patch[key] = value
        model.change(patch)
      },
      onBlur: () => {
        model.shown.touch(field)
      },
    }
  }
}
