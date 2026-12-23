import { useState } from 'react'
import { useCreateAdditional, useCreateOneOff } from './api/occurrences.queries'
import type { ServerFieldErrors, Failure } from './failures'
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
import { useFormFailure } from './useFormFailure'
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
  readonly serviceId?: string | undefined
  /** The currency of the service; a one-off payment starts with the default currency. */
  readonly defaultCurrency?: string | null | undefined
  readonly onSaved: (occurrence: PaymentOccurrence) => void
}

interface Callbacks {
  readonly onSuccess: (occurrence: PaymentOccurrence) => void
  readonly onError: (error: Error) => void
}

interface Sender {
  readonly pending: boolean
  readonly send: (draft: PaymentDraft, callbacks: Callbacks) => void
}

/** One-off or additional: the request and the endpoint follow the service id. */
function useSender(serviceId: string | undefined): Sender {
  const oneOff = useCreateOneOff()
  const additional = useCreateAdditional()
  return {
    pending: oneOff.isPending || additional.isPending,
    send: (draft, callbacks) => {
      if (serviceId === undefined) {
        oneOff.mutate(toOneOffRequest(draft), callbacks)
      } else {
        additional.mutate({ serviceId, request: toAdditionalRequest(draft) }, callbacks)
      }
    },
  }
}

export function usePaymentForm(options: Options): PaymentFormModel {
  const { serviceId } = options
  const currency = options.defaultCurrency ?? (serviceId === undefined ? DEFAULT_CURRENCY : null)
  const [initial] = useState(() => initialPaymentDraft(currency))
  const [draft, setDraft] = useState(initial)
  const failure = useFormFailure()
  const shown = useShownFields()
  const sender = useSender(serviceId)
  const errors = validatePayment(draft, serviceId !== undefined)
  return {
    draft,
    errors,
    shown,
    serverErrors: failure.serverErrors,
    dirty: isPaymentDraftDirty(draft, initial),
    pending: sender.pending,
    failure: failure.banner,
    change: (patch) => {
      failure.clear()
      setDraft((current) => ({ ...current, ...patch }))
    },
    submit: () => {
      if (!isPaymentValid(errors)) {
        shown.showAll()
        return
      }
      failure.clear()
      sender.send(draft, { onSuccess: options.onSaved, onError: failure.record })
    },
  }
}
