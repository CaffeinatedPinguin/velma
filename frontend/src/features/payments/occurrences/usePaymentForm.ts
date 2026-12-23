import { useState } from 'react'
import { useCreateAdditional, useCreateOneOff } from './api/occurrences.queries'
import { FailureKind, failureOf } from './failures'
import type { Failure, ServerFieldErrors } from './failures'
import {
  DEFAULT_CURRENCY,
  initialPaymentDraft,
  isPaymentDraftDirty,
  isPaymentValid,
  toAdditionalRequest,
  toOneOffRequest,
  validatePayment,
} from './paymentFormModel'
import type { PaymentDraft, PaymentErrors } from './paymentFormModel'
import type { PaymentOccurrence } from './state'
import { useShownFields } from './useShownFields'
import type { ShownFields } from './useShownFields'

export interface PaymentFormModel {
  readonly draft: PaymentDraft
  readonly errors: PaymentErrors
  readonly shown: ShownFields
  readonly serverErrors: ServerFieldErrors
  readonly dirty: boolean
  readonly pending: boolean
  readonly failure: Failure | null
  readonly change: (patch: Partial<PaymentDraft>) => void
  readonly submit: () => void
}

interface Options {
  /** With a service id the payment is an additional one of that service. */
  readonly serviceId: string | undefined
  /** The currency of the service; a one-off payment starts with the default currency. */
  readonly defaultCurrency: string | null | undefined
  readonly onSaved: (occurrence: PaymentOccurrence) => void
}

export function usePaymentForm(options: Options): PaymentFormModel {
  const { serviceId } = options
  const [initial] = useState(() =>
    initialPaymentDraft(options.defaultCurrency ?? (serviceId === undefined ? DEFAULT_CURRENCY : null)),
  )
  const [draft, setDraft] = useState(initial)
  const [failure, setFailure] = useState<Failure | null>(null)
  const shown = useShownFields()
  const oneOff = useCreateOneOff()
  const additional = useCreateAdditional()
  const errors = validatePayment(draft, serviceId !== undefined)
  const callbacks = {
    onSuccess: options.onSaved,
    onError: (error: Error) => {
      setFailure(failureOf(error))
    },
  }
  return {
    draft,
    errors,
    shown,
    serverErrors: failure?.kind === FailureKind.FIELD ? failure.fields : {},
    dirty: isPaymentDraftDirty(draft, initial),
    pending: oneOff.isPending || additional.isPending,
    failure: failure?.kind === FailureKind.FIELD ? null : failure,
    change: (patch) => {
      setFailure(null)
      setDraft((current) => ({ ...current, ...patch }))
    },
    submit: () => {
      if (!isPaymentValid(errors)) {
        shown.showAll()
        return
      }
      setFailure(null)
      if (serviceId === undefined) {
        oneOff.mutate(toOneOffRequest(draft), callbacks)
      } else {
        additional.mutate({ serviceId, request: toAdditionalRequest(draft) }, callbacks)
      }
    },
  }
}
