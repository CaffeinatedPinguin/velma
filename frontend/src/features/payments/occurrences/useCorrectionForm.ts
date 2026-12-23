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
import type { Failure, ServerFieldErrors } from './failures'
import type { PaymentOccurrence } from './state'
import { useFormFailure } from './useFormFailure'
import { useShownFields } from '../../../shared/ui'
import type { ShownFields } from '../../../shared/ui'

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
  const failure = useFormFailure()
  const shown = useShownFields()
  const correct = useCorrectOccurrence()
  const errors = validateCorrection(draft, occurrence)

  return {
    draft,
    errors,
    shown,
    serverErrors: failure.serverErrors,
    dirty: isCorrectDraftDirty(draft, initial),
    pending: correct.isPending,
    failure: failure.banner,
    change: (patch) => {
      failure.clear()
      setDraft((current) => ({ ...current, ...patch }))
    },
    submit: () => {
      if (!isCorrectionValid(errors)) {
        shown.showAll()

        return
      }

      failure.clear()
      correct.mutate(
        { id: occurrence.id, request: toCorrectRequest(draft) },
        {
          onSuccess: onSaved,
          onError: failure.record,
        },
      )
    },
  }
}
