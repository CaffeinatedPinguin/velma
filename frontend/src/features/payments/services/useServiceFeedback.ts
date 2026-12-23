import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toApiException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'
import { serverFieldErrors } from './serverErrors'
import type { ServerFieldErrors } from './serverErrors'
import { errorCounts, ServiceField } from './validation'
import type { ServiceErrors } from './validation'

/** What went wrong with the last save, other than a field the form can point at. */
export const SaveFailure = { NONE: 'none', MISSING: 'missing', FAILED: 'failed' } as const
export type SaveFailure = (typeof SaveFailure)[keyof typeof SaveFailure]

/** The error field a changed draft key clears (a reminder's days belong to the whole reminder). */
const FIELD_OF_KEY: Readonly<Record<string, string>> = {
  dueSoon: ServiceField.DUE_SOON_DAYS,
  missingInvoice: ServiceField.MISSING_INVOICE_DAYS,
  serviceEnd: ServiceField.SERVICE_END_DAYS,
}

interface Feedback {
  /** The fields whose client rule may show: left once, or a save was tried. */
  readonly shown: ReadonlySet<ServiceField>
  readonly serverErrors: ServerFieldErrors
  readonly failure: SaveFailure
}

const NO_FEEDBACK: Feedback = { shown: new Set(), serverErrors: {}, failure: SaveFailure.NONE }

export interface ServiceFeedback {
  readonly failure: SaveFailure
  /** The number of fields with a visible error in each tab. */
  readonly tabErrors: Readonly<Record<string, number>>
  readonly message: (field: ServiceField) => string | undefined
  readonly touch: (field: ServiceField) => void
  /** A changed draft key drops the server error of its field and the save failure. */
  readonly edited: (keys: readonly string[]) => void
  /** A save was tried: every failing rule shows. */
  readonly showAll: (fields: readonly ServiceField[]) => void
  /** Records what the server said; returns the fields it pointed at. */
  readonly rejected: (error: unknown) => ServiceField[]
  readonly clearFailure: () => void
}

function failureOf(error: unknown): SaveFailure {
  return toApiException(error).code === ErrorCode.PAYMENT_SERVICE_NOT_FOUND
    ? SaveFailure.MISSING
    : SaveFailure.FAILED
}

function visibleFields(rules: ServiceErrors, feedback: Feedback): ServiceField[] {
  const failing = (Object.keys(rules) as ServiceField[]).filter((field) =>
    feedback.shown.has(field),
  )

  return [...failing, ...(Object.keys(feedback.serverErrors) as ServiceField[])]
}

function withoutKeys(errors: ServerFieldErrors, keys: readonly string[]): ServerFieldErrors {
  const dropped = new Set(keys.map((key) => FIELD_OF_KEY[key] ?? key))

  return Object.fromEntries(Object.entries(errors).filter(([field]) => !dropped.has(field)))
}

/** Which errors the person sees: server answers at once, a client rule once the field was left. */
export function useServiceFeedback(rules: ServiceErrors): ServiceFeedback {
  const { t } = useTranslation()
  const [feedback, setFeedback] = useState(NO_FEEDBACK)
  const patch = (next: Partial<Feedback>): void => {
    setFeedback((current) => ({ ...current, ...next }))
  }
  const message = (field: ServiceField): string | undefined => {
    const code = feedback.serverErrors[field]

    if (code !== undefined) {
      return t(`payments.error.${code}`, { defaultValue: t('payments.services.validation.server') })
    }

    const rule = rules[field]

    return rule !== undefined && feedback.shown.has(field)
      ? t(`payments.services.validation.${rule}`)
      : undefined
  }

  return {
    failure: feedback.failure,
    tabErrors: errorCounts(visibleFields(rules, feedback)),
    message,
    touch: (field) => {
      setFeedback((current) => ({ ...current, shown: new Set(current.shown).add(field) }))
    },
    edited: (keys) => {
      patch({ serverErrors: withoutKeys(feedback.serverErrors, keys), failure: SaveFailure.NONE })
    },
    showAll: (fields) => {
      patch({ shown: new Set(fields), failure: SaveFailure.NONE })
    },
    rejected: (error) => {
      const serverErrors = serverFieldErrors(error)
      const fields = Object.keys(serverErrors) as ServiceField[]

      patch({ serverErrors, failure: fields.length === 0 ? failureOf(error) : SaveFailure.NONE })

      return fields
    },
    clearFailure: () => {
      patch({ failure: SaveFailure.NONE })
    },
  }
}
