import { useForm } from '@mantine/form'
import type { UseFormReturnType } from '@mantine/form'
import { useRef, useState } from 'react'
import type { RefObject, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { applyApiException, isNotFoundException } from '../../../shared/api'
import type { NoteListRequest, NoteListResponse } from '../../../shared/api/generated/types'
import { normalizeNoteListName, validateNoteListName } from './model'
import type { NoteListFormValues } from './model'
import { useCreateNoteList, useUpdateNoteList } from './noteLists.queries'

interface NoteListSaveErrorModel {
  readonly saveError: string | null
  readonly handleError: (error: unknown) => void
  readonly clearError: () => void
}

function useNoteListSaveError(
  form: UseFormReturnType<NoteListFormValues>,
  onMissing: () => void,
): NoteListSaveErrorModel {
  const { t } = useTranslation()
  const [saveError, setSaveError] = useState<string | null>(null)

  return {
    saveError,
    handleError: (error) => {
      const exception = applyApiException(form, error)

      if (exception === null) {
        return
      }

      if (isNotFoundException(exception)) {
        onMissing()

        return
      }

      setSaveError(t('notes.lists.saveError'))
    },
    clearError: () => {
      setSaveError(null)
    },
  }
}

interface NoteListSaveModel {
  readonly saveError: string | null
  readonly submitting: boolean
  readonly canSubmit: boolean
  readonly submit: (event?: SyntheticEvent<HTMLFormElement>) => void
  readonly retry: () => void
}

interface RunSaveOptions {
  readonly list: NoteListResponse | null
  readonly request: NoteListRequest
  readonly encrypted: boolean
  readonly createList: ReturnType<typeof useCreateNoteList>
  readonly updateList: ReturnType<typeof useUpdateNoteList>
  readonly onClose: () => void
  readonly handleError: (error: unknown) => void
  readonly inFlight: RefObject<boolean>
}

function runSave(options: RunSaveOptions): void {
  const { list, request, encrypted, createList, updateList, onClose, handleError, inFlight } =
    options
  const settle = (): void => {
    inFlight.current = false
  }
  const callbacks = {
    onSuccess: () => {
      settle()
      onClose()
    },
    onError: (error: Error) => {
      settle()
      handleError(error)
    },
  }

  if (list === null) {
    createList.mutate(encrypted ? { ...request, encrypted } : request, callbacks)

    return
  }

  updateList.mutate({ id: list.id, request }, callbacks)
}

function useSaveNoteList(
  list: NoteListResponse | null,
  form: UseFormReturnType<NoteListFormValues>,
  onClose: () => void,
  onMissing: () => void,
): NoteListSaveModel {
  const { saveError, handleError, clearError } = useNoteListSaveError(form, onMissing)
  const createList = useCreateNoteList()
  const updateList = useUpdateNoteList()
  const inFlight = useRef(false)
  const submitting = createList.isPending || updateList.isPending

  const submit = (event?: SyntheticEvent<HTMLFormElement>): void => {
    event?.preventDefault()
    if (submitting || inFlight.current || form.validate().hasErrors) {
      return
    }

    clearError()
    inFlight.current = true
    const request: NoteListRequest = { name: normalizeNoteListName(form.values.name) }
    const { encrypted } = form.values

    runSave({ list, request, encrypted, createList, updateList, onClose, handleError, inFlight })
  }

  const canSubmit = form.isDirty() && form.isValid() && form.errors.name === undefined

  return { saveError, submitting, canSubmit, submit, retry: submit }
}

interface NoteListDiscardModel {
  readonly discardOpened: boolean
  readonly requestClose: () => void
  readonly dismissDiscard: () => void
}

function useDiscardConfirmation(
  form: UseFormReturnType<NoteListFormValues>,
  onClose: () => void,
): NoteListDiscardModel {
  const [discardOpened, setDiscardOpened] = useState(false)

  return {
    discardOpened,
    requestClose: () => {
      if (form.isDirty()) {
        setDiscardOpened(true)

        return
      }

      onClose()
    },
    dismissDiscard: () => {
      setDiscardOpened(false)
    },
  }
}

export interface NoteListEditorOptions {
  readonly list: NoteListResponse | null
  readonly onClose: () => void
  readonly onMissing: () => void
}

export interface NoteListEditorModel extends NoteListSaveModel, NoteListDiscardModel {
  readonly form: UseFormReturnType<NoteListFormValues>
  readonly isEditing: boolean
}

export function useNoteListEditorModel(options: NoteListEditorOptions): NoteListEditorModel {
  const { list, onClose, onMissing } = options
  const form = useForm<NoteListFormValues>({
    initialValues: { name: list?.name ?? '', encrypted: false },
    validate: { name: (value) => validateNoteListName(value) },
    validateInputOnChange: true,
  })
  const save = useSaveNoteList(list, form, onClose, onMissing)
  const discard = useDiscardConfirmation(form, onClose)

  return { ...save, ...discard, form, isEditing: list !== null }
}
