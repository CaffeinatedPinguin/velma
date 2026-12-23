import { useState } from 'react'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { useCreatePaymentService, useUpdatePaymentService } from './api/services.queries'
import { draftFromService, emptyDraft, isDraftDirty, ServiceTab } from './model'
import type { ServiceDraft } from './model'
import { toNewRequest, toReplaceRequest } from './requests'
import { useServiceFeedback } from './useServiceFeedback'
import type { SaveFailure, ServiceFeedback } from './useServiceFeedback'
import { firstTabWithError, validateDraft } from './validation'
import type { ServiceErrors, ServiceField } from './validation'

export interface ServiceFormModel {
  readonly draft: ServiceDraft
  /** True for a new service: only it writes the rhythm, an edit never does. */
  readonly rhythmWritten: boolean
  readonly dirty: boolean
  readonly pending: boolean
  readonly failure: SaveFailure
  readonly tab: string
  readonly tabErrors: Readonly<Record<string, number>>
  readonly setTab: (tab: string) => void
  readonly change: (patch: Partial<ServiceDraft>) => void
  readonly touch: (field: ServiceField) => void
  /** The translated message of a field that shows an error now, or undefined. */
  readonly message: (field: ServiceField) => string | undefined
  readonly submit: () => void
}

interface FormOptions {
  /** Null while a new service is written. */
  readonly service: PaymentServiceResponse | null
  readonly today: string
  readonly onSaved: (service: PaymentServiceResponse) => void
}

interface Callbacks {
  readonly onSuccess: (service: PaymentServiceResponse) => void
  readonly onError: (error: Error) => void
}

interface SaveCall {
  readonly pending: boolean
  readonly run: (draft: ServiceDraft, callbacks: Callbacks) => void
}

function useSaveCall(service: PaymentServiceResponse | null): SaveCall {
  const create = useCreatePaymentService()
  const update = useUpdatePaymentService()

  return {
    pending: create.isPending || update.isPending,
    run: (draft, callbacks) => {
      if (service === null) {
        create.mutate(toNewRequest(draft), callbacks)
      } else {
        update.mutate({ id: service.id, request: toReplaceRequest(draft) }, callbacks)
      }
    },
  }
}

interface SubmitContext {
  readonly draft: ServiceDraft
  readonly rules: ServiceErrors
  readonly save: SaveCall
  readonly feedback: ServiceFeedback
  readonly openTab: (tab: string) => void
  readonly onSaved: (service: PaymentServiceResponse) => void
}

/** A failed rule or a server answer opens the first tab that holds an error. */
function useSubmit(context: SubmitContext): () => void {
  const { draft, rules, save, feedback, openTab, onSaved } = context
  const openFirstError = (fields: readonly ServiceField[]): void => {
    const first = firstTabWithError(fields)

    if (first !== null) {
      openTab(first)
    }
  }

  return () => {
    const failing = Object.keys(rules) as ServiceField[]

    if (failing.length > 0) {
      feedback.showAll(failing)
      openFirstError(failing)

      return
    }

    feedback.clearFailure()
    save.run(draft, {
      onSuccess: onSaved,
      onError: (error) => {
        openFirstError(feedback.rejected(error))
      },
    })
  }
}

export function useServiceForm({ service, today, onSaved }: FormOptions): ServiceFormModel {
  const [initial] = useState(() =>
    service === null ? emptyDraft(today) : draftFromService(service),
  )
  const [draft, setDraft] = useState(initial)
  const [tab, setTab] = useState<string>(ServiceTab.DATA)
  const save = useSaveCall(service)
  const rules = validateDraft(draft, service === null)
  const feedback = useServiceFeedback(rules)
  const submit = useSubmit({ draft, rules, save, feedback, openTab: setTab, onSaved })

  return {
    draft,
    rhythmWritten: service === null,
    dirty: isDraftDirty(draft, initial),
    pending: save.pending,
    failure: feedback.failure,
    tab,
    tabErrors: feedback.tabErrors,
    setTab,
    change: (patch) => {
      feedback.edited(Object.keys(patch))
      setDraft((current) => ({ ...current, ...patch }))
    },
    touch: feedback.touch,
    message: feedback.message,
    submit,
  }
}
