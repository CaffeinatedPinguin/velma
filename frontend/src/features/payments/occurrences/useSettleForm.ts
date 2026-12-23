import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBusinessDate } from '../../../shared/date'
import { useSettleOccurrence } from './api/occurrences.queries'
import { FailureKind } from './failures'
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
import { useFormFailure } from './useFormFailure'
import type { FormFailure } from './useFormFailure'
import { useShownFields } from '../../../shared/ui'
import type { ShownFields } from '../../../shared/ui'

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

interface Sender {
  readonly pending: boolean
  readonly send: (draft: SettleDraft) => void
}

/** Sends the settlement and sorts the answer: done, already settled, or a failure to show. */
function useSender(options: Options, today: string, failure: FormFailure): Sender {
  const { occurrence, timeZone } = options
  const settle = useSettleOccurrence()

  return {
    pending: settle.isPending,
    send: (draft) => {
      const request = toSettleRequest(draft, { occurrence, today, timeZone })

      settle.mutate(
        { id: occurrence.id, request },
        {
          onSuccess: options.onSettled,
          onError: (error) => {
            if (failure.record(error).kind === FailureKind.ALREADY_SETTLED) {
              options.onAlreadySettled()
            }
          },
        },
      )
    },
  }
}

/**
 * The state of the settle fields, apart from any dialog around them: the dialog
 * and the step of the settle session both own one and render `SettleFields`.
 */
export function useSettleForm(options: Options): SettleFormModel {
  const { i18n } = useTranslation()
  const today = useBusinessDate(options.timeZone)
  const [initial] = useState(() => initialSettleDraft(options.occurrence, i18n.language))
  const [draft, setDraft] = useState(initial)
  const failure = useFormFailure()
  const shown = useShownFields()
  const sender = useSender(options, today, failure)
  const errors = validateSettle(draft, today)

  return {
    draft,
    today,
    errors,
    shown,
    serverErrors: failure.serverErrors,
    dirty: isSettleDraftDirty(draft, initial),
    pending: sender.pending,
    failure: failure.banner,
    change: (patch) => {
      failure.clear()
      setDraft((current) => ({ ...current, ...patch }))
    },
    submit: () => {
      if (!isSettleValid(errors)) {
        shown.showAll()

        return
      }

      failure.clear()
      sender.send(draft)
    },
  }
}
