import { useForm } from '@mantine/form'
import type { UseFormReturnType } from '@mantine/form'
import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { applyApiException, isNotFoundException } from '../../../shared/api'
import type { TaskListRequest, TaskListResponse } from '../../../shared/api/generated/types'
import { useCreateTaskList, useUpdateTaskList } from '../api/taskLists.queries'
import { normalizeTaskListName, validateTaskListName } from '../model'
import type { TaskListFormValues } from '../model'

interface TaskListSaveErrorModel {
  readonly saveError: string | null
  readonly handleError: (error: unknown) => void
  readonly clearError: () => void
}

function useTaskListSaveError(
  form: UseFormReturnType<TaskListFormValues>,
  onMissing: () => void,
): TaskListSaveErrorModel {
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

      setSaveError(t('tasks.saveError'))
    },
    clearError: () => {
      setSaveError(null)
    },
  }
}

interface TaskListSaveModel {
  readonly saveError: string | null
  readonly submitting: boolean
  readonly canSubmit: boolean
  readonly submit: (event?: SyntheticEvent<HTMLFormElement>) => void
  readonly retry: () => void
}

function useSaveTaskList(
  list: TaskListResponse | null,
  form: UseFormReturnType<TaskListFormValues>,
  onClose: () => void,
  onMissing: () => void,
): TaskListSaveModel {
  const { saveError, handleError, clearError } = useTaskListSaveError(form, onMissing)
  const createList = useCreateTaskList()
  const updateList = useUpdateTaskList()
  // Enter can submit again before the pending mutation re-renders the disabled
  // button; one save in flight means one request.
  const submitting = createList.isPending || updateList.isPending

  const submit = form.onSubmit((values) => {
    if (submitting) {
      return
    }

    clearError()
    const request: TaskListRequest = { name: normalizeTaskListName(values.name) }

    if (list === null) {
      createList.mutate(request, { onSuccess: onClose, onError: handleError })

      return
    }

    updateList.mutate({ id: list.id, request }, { onSuccess: onClose, onError: handleError })
  })

  // Mantine's own form state decides: a clean draft saves nothing, and neither
  // does an invalid one or one carrying a server error under the field.
  const canSubmit = form.isDirty() && form.isValid() && form.errors.name === undefined

  return { saveError, submitting, canSubmit, submit, retry: submit }
}

interface TaskListDiscardModel {
  readonly discardOpened: boolean
  readonly requestClose: () => void
  readonly dismissDiscard: () => void
}

function useDiscardConfirmation(
  form: UseFormReturnType<TaskListFormValues>,
  onClose: () => void,
): TaskListDiscardModel {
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

export interface TaskListEditorOptions {
  readonly list: TaskListResponse | null
  readonly onClose: () => void
  readonly onMissing: () => void
}

export interface TaskListEditorModel extends TaskListSaveModel, TaskListDiscardModel {
  readonly form: UseFormReturnType<TaskListFormValues>
  readonly isEditing: boolean
}

export function useTaskListEditorModel(options: TaskListEditorOptions): TaskListEditorModel {
  const { list, onClose, onMissing } = options
  const form = useForm<TaskListFormValues>({
    initialValues: { name: list?.name ?? '' },
    validate: { name: (value) => validateTaskListName(value) },
    validateInputOnChange: true,
  })
  const save = useSaveTaskList(list, form, onClose, onMissing)
  const discard = useDiscardConfirmation(form, onClose)

  return { ...save, ...discard, form, isEditing: list !== null }
}
