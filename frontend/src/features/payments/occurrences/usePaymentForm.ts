import { useState } from 'react'
import { useCreateAdditional, useCreateOneOff } from './api/occurrences.queries'
import type { ServerFieldErrors, Failure } from './failures'
import {
  DEFAULT_CURRENCY,
  initialPaymentDraft,
  isPaymentDraftDirty,
  PaymentKind,
  isPaymentValid,
  toAdditionalRequest,
  toOneOffRequest,
  validatePayment,
  withKind,
  withService,
} from './paymentFormModel'
import type { PaymentDraft, PaymentErrors } from './paymentFormModel'
import type { PaymentOccurrence } from './state'
import { useFormFailure } from './useFormFailure'
import { useShownFields } from '../../../shared/ui'
import type { ShownFields } from '../../../shared/ui'

export interface PaymentFormModel {
  readonly draft: PaymentDraft
  readonly errors: PaymentErrors
  readonly shown: ShownFields
  readonly serverErrors: ServerFieldErrors
  readonly dirty: boolean
  readonly pending: boolean
  readonly failure: Failure | null
  readonly change: (patch: Partial<PaymentDraft>) => void
  readonly setKind: (kind: PaymentKind) => void
  /** Chooses the service of an additional payment; its currency fills an untyped currency. */
  readonly setService: (serviceId: string, currency: string | null | undefined) => void
  readonly submit: () => void
}

interface Options {
  /** Set by the caller: the payment is an additional one of that service and the kind is fixed. */
  readonly serviceId?: string | undefined
  /** The currency of the fixed service; a one-off payment starts with the default currency. */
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

/** One-off or additional: the request and the endpoint follow the chosen service. */
function useSender(fixedServiceId: string | undefined): Sender {
  const oneOff = useCreateOneOff()
  const additional = useCreateAdditional()

  return {
    pending: oneOff.isPending || additional.isPending,
    send: (draft, callbacks) => {
      const serviceId =
        fixedServiceId ?? (draft.kind === PaymentKind.SERVICE ? draft.serviceId : undefined)

      if (serviceId === undefined) {
        oneOff.mutate(toOneOffRequest(draft), callbacks)
      } else {
        additional.mutate({ serviceId, request: toAdditionalRequest(draft) }, callbacks)
      }
    },
  }
}

function initialOf(options: Options): PaymentDraft {
  const fixed = options.serviceId !== undefined
  const currency = options.defaultCurrency ?? (fixed ? null : DEFAULT_CURRENCY)

  return { ...initialPaymentDraft(currency, fixed), currencyTyped: false }
}

interface Changes {
  readonly change: PaymentFormModel['change']
  readonly setKind: PaymentFormModel['setKind']
  readonly setService: PaymentFormModel['setService']
}

/** The ways the draft changes; each one drops the failure of the last send. */
function useChanges(
  setDraft: (next: (current: PaymentDraft) => PaymentDraft) => void,
  clearFailure: () => void,
): Changes {
  const update = (next: (current: PaymentDraft) => PaymentDraft): void => {
    clearFailure()
    setDraft(next)
  }

  return {
    change: (patch) => {
      update((current) => ({
        ...current,
        ...patch,
        currencyTyped: current.currencyTyped || patch.currency !== undefined,
      }))
    },
    setKind: (kind) => {
      update((current) => withKind(current, kind))
    },
    setService: (id, currency) => {
      update((current) => withService(current, id, currency))
    },
  }
}

export function usePaymentForm(options: Options): PaymentFormModel {
  const [initial] = useState(() => initialOf(options))
  const [draft, setDraft] = useState(initial)
  const failure = useFormFailure()
  const shown = useShownFields()
  const sender = useSender(options.serviceId)
  const errors = validatePayment(draft, options.serviceId !== undefined)
  const changes = useChanges(setDraft, failure.clear)

  return {
    ...changes,
    draft,
    errors,
    shown,
    serverErrors: failure.serverErrors,
    dirty: isPaymentDraftDirty(draft, initial),
    pending: sender.pending,
    failure: failure.banner,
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
