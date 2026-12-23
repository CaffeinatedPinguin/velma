import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCorrectOccurrence } from './api/occurrences.queries'
import {
  initialCorrectDraft,
  isCorrectDraftDirty,
  isCorrectionValid,
  toCorrectRequest,
  validateCorrection,
} from './correctModel'
import type { CorrectDraft, CorrectErrors } from './correctModel'
import { FailureKind, failureOf } from './failures'
import type { Failure, ServerFieldErrors } from './failures'
import type { PaymentOccurrence } from './state'
import { useShownFields } from './useShownFields'
import type { ShownFields } from './useShownFields'

export interface CorrectionModel {
  readonly draft: CorrectDraft
  readonly errors: CorrectErrors
  readonly shown: ShownFields
  readonly serverErrors: ServerFieldErrors
  readonly dirty: boolean
  readonly pending: boolean
  readonly failure: Failure | null
  readonly change: (patch: Partial<CorrectDraft>) => void
  readonly submit: () => void
}

/** The draft of correcting a payment: amount, currency, due date and note. */
export function useCorrectionForm(
  occurrence: PaymentOccurrence,
  onSaved: (occurrence: PaymentOccurrence) => void,
): CorrectionModel {
  const { i18n } = useTranslation()
  const [initial] = useState(() => initialCorrectDraft(occurrence, i18n.language))
  const [draft, setDraft] = useState(initial)
  const [failure, setFailure] = useState<Failure | null>(null)
  const shown = useShownFields()
  const correct = useCorrectOccurrence()
  const errors = validateCorrection(draft, occurrence)
  return {
    draft,
    errors,
    shown,
    serverErrors: failure?.kind === FailureKind.FIELD ? failure.fields : {},
    dirty: isCorrectDraftDirty(draft, initial),
    pending: correct.isPending,
    failure: failure?.kind === FailureKind.FIELD ? null : failure,
    change: (patch) => {
      setFailure(null)
      setDraft((current) => ({ ...current, ...patch }))
    },
    submit: () => {
      if (!isCorrectionValid(errors)) {
        shown.showAll()
        return
      }
      setFailure(null)
      correct.mutate(
        { id: occurrence.id, request: toCorrectRequest(draft) },
        {
          onSuccess: onSaved,
          onError: (error) => {
            setFailure(failureOf(error))
          },
        },
      )
    },
  }
}
