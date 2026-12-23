import { useState } from 'react'
import { apiFieldErrors, toApiException } from '../../../shared/api'
import { ErrorCode } from '../../../shared/api/generated/enums'
import type {
  PaymentMethodRequest,
  PaymentMethodResponse,
} from '../../../shared/api/generated/types'
import { useCreatePaymentMethod, useUpdatePaymentMethod } from './api/methods.queries'
import {
  DEFAULT_CUSTOM_REMINDER_DAYS,
  draftFromMethod,
  EMPTY_METHOD_DRAFT,
  isMethodDraftDirty,
  isMethodDraftValid,
  ReminderMode,
  toMethodRequest,
  validateMethodDraft,
} from './model'
import type { MethodDraft, MethodDraftErrors } from './model'

/** What went wrong with the last save, other than a field the form can point at. */
export const SaveFailure = {
  NONE: 'none',
  /** 409 payment_method_in_use: the digits and the expiry are locked. */
  IN_USE: 'inUse',
  MISSING: 'missing',
  FAILED: 'failed',
} as const
export type SaveFailure = (typeof SaveFailure)[keyof typeof SaveFailure]

const FIELD_OF_POINTER: Readonly<Record<string, keyof MethodDraftErrors>> = {
  name: 'name',
  lastFour: 'lastFour',
  expiryMonth: 'expiry',
  expiryYear: 'expiry',
  paypalEmail: 'paypalEmail',
  bankName: 'bankName',
  expiryReminderDays: 'reminderDays',
}

const ALL_FIELDS: ReadonlySet<keyof MethodDraftErrors> = new Set([
  'name',
  'lastFour',
  'expiry',
  'paypalEmail',
  'bankName',
  'reminderDays',
])

export type ServerFieldErrors = Partial<Record<keyof MethodDraftErrors, string>>

export interface MethodEditorModel {
  readonly draft: MethodDraft
  readonly errors: MethodDraftErrors
  /** The client errors the person may see yet: after the field was left or a save was tried. */
  readonly shown: ReadonlySet<keyof MethodDraftErrors>
  readonly serverErrors: ServerFieldErrors
  readonly dirty: boolean
  readonly pending: boolean
  readonly failure: SaveFailure
  /** The card digits and the expiry cannot change: the server said the method is in the history. */
  readonly locked: boolean
  readonly change: (patch: Partial<MethodDraft>) => void
  readonly touch: (field: keyof MethodDraftErrors) => void
  readonly submit: () => void
}

interface EditorOptions {
  readonly method: PaymentMethodResponse | null
  readonly onSaved: () => void
}

function serverErrorsOf(error: unknown): ServerFieldErrors {
  const result: ServerFieldErrors = {}
  for (const [pointer, code] of Object.entries(apiFieldErrors(error))) {
    const field = FIELD_OF_POINTER[pointer]
    if (field !== undefined) {
      result[field] = code
    }
  }
  return result
}

function failureOf(error: unknown): SaveFailure {
  const exception = toApiException(error)
  if (exception.code === ErrorCode.PAYMENT_METHOD_IN_USE) {
    return SaveFailure.IN_USE
  }
  if (exception.code === ErrorCode.PAYMENT_METHOD_NOT_FOUND) {
    return SaveFailure.MISSING
  }
  return SaveFailure.FAILED
}

/** The fields of the draft a lock puts back to what is stored. */
function lockedBack(draft: MethodDraft, base: MethodDraft): MethodDraft {
  return {
    ...draft,
    type: base.type,
    lastFour: base.lastFour,
    expiry: base.expiry,
    singleUse: base.singleUse,
  }
}

interface SaveState {
  readonly failure: SaveFailure
  readonly serverErrors: ServerFieldErrors
  readonly locked: boolean
  readonly clear: () => void
  /** Records what the server said; `onLocked` runs when the digits and the expiry got locked. */
  readonly fail: (error: unknown, onLocked: () => void) => void
}

function useSaveState(): SaveState {
  const [failure, setFailure] = useState<SaveFailure>(SaveFailure.NONE)
  const [serverErrors, setServerErrors] = useState<ServerFieldErrors>({})
  const [locked, setLocked] = useState(false)
  return {
    failure,
    serverErrors,
    locked,
    clear: () => {
      setFailure(SaveFailure.NONE)
      setServerErrors({})
    },
    fail: (error, onLocked) => {
      const next = failureOf(error)
      setFailure(next)
      setServerErrors(serverErrorsOf(error))
      if (next === SaveFailure.IN_USE) {
        setLocked(true)
        onLocked()
      }
    },
  }
}

function withOwnDays(next: MethodDraft, patch: Partial<MethodDraft>): MethodDraft {
  const needsDays = patch.reminderMode === ReminderMode.CUSTOM && next.reminderDays.trim() === ''
  return needsDays ? { ...next, reminderDays: DEFAULT_CUSTOM_REMINDER_DAYS } : next
}

interface SaveCall {
  readonly pending: boolean
  readonly run: (
    request: PaymentMethodRequest,
    options: { onSuccess: () => void; onError: (error: Error) => void },
  ) => void
}

/** Creates a new method or updates the open one. */
function useSaveCall(method: PaymentMethodResponse | null): SaveCall {
  const create = useCreatePaymentMethod()
  const update = useUpdatePaymentMethod()
  return {
    pending: create.isPending || update.isPending,
    run: (request, options) => {
      if (method === null) {
        create.mutate(request, options)
      } else {
        update.mutate({ id: method.id, request }, options)
      }
    },
  }
}

interface ShownFields {
  readonly shown: ReadonlySet<keyof MethodDraftErrors>
  readonly touch: (field: keyof MethodDraftErrors) => void
  readonly showAll: () => void
}

function useShownFields(): ShownFields {
  const [shown, setShown] = useState<ReadonlySet<keyof MethodDraftErrors>>(new Set())
  return {
    shown,
    touch: (field) => {
      setShown((current) => new Set(current).add(field))
    },
    showAll: () => {
      setShown(ALL_FIELDS)
    },
  }
}

function initialDraft(method: PaymentMethodResponse | null): MethodDraft {
  return method === null ? EMPTY_METHOD_DRAFT : draftFromMethod(method)
}

export function useMethodEditor({ method, onSaved }: EditorOptions): MethodEditorModel {
  const [initial] = useState(() => initialDraft(method))
  const [draft, setDraft] = useState(initial)
  const fields = useShownFields()
  const state = useSaveState()
  const save = useSaveCall(method)
  const errors = validateMethodDraft(draft)
  return {
    draft,
    errors,
    shown: fields.shown,
    serverErrors: state.serverErrors,
    dirty: isMethodDraftDirty(draft, initial),
    pending: save.pending,
    failure: state.failure,
    // The server says up front that a used method keeps its identity; a 409 covers a race.
    locked: state.locked || method?.identityLocked === true,
    change: (patch) => {
      state.clear()
      setDraft((current) => withOwnDays({ ...current, ...patch }, patch))
    },
    touch: fields.touch,
    submit: () => {
      if (!isMethodDraftValid(errors)) {
        fields.showAll()
        return
      }
      state.clear()
      save.run(toMethodRequest(draft), {
        onSuccess: onSaved,
        // The digits and the date are put back; the rest of the draft stays.
        onError: (error) => {
          state.fail(error, () => {
            setDraft((current) => lockedBack(current, initial))
          })
        },
      })
    },
  }
}
