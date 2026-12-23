import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBusinessDate } from '../../../shared/date'
import { useSettleOccurrence } from './api/occurrences.queries'
import { FailureKind, failureOf } from './failures'
import type { Failure, ServerFieldErrors } from './failures'
import {
  initialSettleDraft,
  isSettleDraftDirty,
  isSettleValid,
  toSettleRequest,
  validateSettle,
} from './settleModel'
import type { SettleDraft, SettleErrors } from './settleModel'
import type { PaymentOccurrence } from './state'
import { useShownFields } from './useShownFields'
import type { ShownFields } from './useShownFields'

export interface SettleFormModel {
  readonly draft: SettleDraft
  /** The person's "today"; the date field is shown with it. */
  readonly today: string
  readonly errors: SettleErrors
  readonly shown: ShownFields
  readonly serverErrors: ServerFieldErrors
  readonly dirty: boolean
  readonly pending: boolean
  /** The last failure that is not a field error: a conflict or a failed request. */
  readonly failure: Failure | null
  readonly change: (patch: Partial<SettleDraft>) => void
  readonly submit: () => void
}

interface Options {
  readonly occurrence: PaymentOccurrence
  /** The IANA zone of the person; the paid day is built and shown in it. */
  readonly timeZone: string
  readonly onSettled: (occurrence: PaymentOccurrence) => void
  /** 409 occurrence_already_settled: the occurrence was reloaded, nothing is sent again. */
  readonly onAlreadySettled: () => void
}

/**
 * The state of the settle fields, apart from any dialog around them: the dialog
 * and the step of the settle session both own one and render `SettleFields`.
 */
export function useSettleForm(options: Options): SettleFormModel {
  const { occurrence, timeZone } = options
  const { i18n } = useTranslation()
  const today = useBusinessDate(timeZone)
  const [initial] = useState(() => initialSettleDraft(occurrence, i18n.language))
  const [draft, setDraft] = useState(initial)
  const [failure, setFailure] = useState<Failure | null>(null)
  const shown = useShownFields()
  const settle = useSettleOccurrence()
  const errors = validateSettle(draft, today)

  const fail = (error: unknown): void => {
    const next = failureOf(error)
    setFailure(next)
    if (next.kind === FailureKind.ALREADY_SETTLED) {
      options.onAlreadySettled()
    }
  }

  return {
    draft,
    today,
    errors,
    shown,
    serverErrors: failure?.kind === FailureKind.FIELD ? failure.fields : {},
    dirty: isSettleDraftDirty(draft, initial),
    pending: settle.isPending,
    failure: failure?.kind === FailureKind.FIELD ? null : failure,
    change: (patch) => {
      setFailure(null)
      setDraft((current) => ({ ...current, ...patch }))
    },
    submit: () => {
      if (!isSettleValid(errors)) {
        shown.showAll()
        return
      }
      setFailure(null)
      settle.mutate(
        { id: occurrence.id, request: toSettleRequest(draft, { occurrence, today, timeZone }) },
        { onSuccess: options.onSettled, onError: fail },
      )
    },
  }
}
