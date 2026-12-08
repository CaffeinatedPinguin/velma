import { schemaResolver, useForm } from '@mantine/form'
import type { UseFormReturnType } from '@mantine/form'
import { useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { RefObject, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { applyApiException, isNotFoundException } from '../../../shared/api'
import type { TaskResponse, UpdateTaskResponse } from '../../../shared/api/generated/types'
import { useDeleteTask } from '../api/taskCommands.queries'
import { taskListsQueryKey, useUpdateTask } from '../api/tasks.queries'
import {
  isTaskDraftChanged,
  taskEditorSchema,
  taskEditorValues,
  taskUpdateRequest,
} from './taskEditorModel'
import type { TaskEditorValues } from './taskEditorModel'

interface TaskEditorSaveModel {
  readonly saveError: string | null
  readonly submitting: boolean
  readonly canSubmit: boolean
  readonly submit: (event?: SyntheticEvent<HTMLFormElement>) => void
  readonly retry: () => void
}

interface TaskEditorDeleteModel {
  readonly deleteOpened: boolean
  readonly deleteError: string | null
  readonly deleting: boolean
  readonly requestDelete: () => void
  readonly cancelDelete: () => void
  readonly confirmDelete: () => void
}

interface TaskEditorDiscardModel {
  readonly discardOpened: boolean
  readonly requestClose: () => void
  readonly cancelDiscard: () => void
  readonly discard: () => void
}

export interface TaskEditorModel
  extends TaskEditorSaveModel, TaskEditorDeleteModel, TaskEditorDiscardModel {
  readonly form: UseFormReturnType<TaskEditorValues>
}

interface TaskEditorOptions {
  readonly task: TaskResponse
  readonly onClose: () => void
  readonly onMissing: () => void
  readonly onDirtyChange: (dirty: boolean) => void
}

interface SaveCallbacks {
  readonly onSuccess: (response: UpdateTaskResponse) => void
  readonly onError: (error: unknown) => void
}

interface DeleteCallbacks {
  readonly onSuccess: () => void
  readonly onError: (error: unknown) => void
}

interface SaveCallbacksOptions {
  readonly mounted: RefObject<boolean>
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly queryClient: QueryClient
  readonly onClose: () => void
  readonly onMissing: () => void
  readonly showError: () => void
}

/** A response for a task the editor no longer shows must not touch the new one. */
function useMountedRef(): RefObject<boolean> {
  const mounted = useRef(true)
  useEffect(
    () => () => {
      mounted.current = false
    },
    [],
  )
  return mounted
}

function handleSaveFailure(
  error: unknown,
  form: UseFormReturnType<TaskEditorValues>,
  onMissing: () => void,
  showError: () => void,
): void {
  const exception = applyApiException(form, error)
  if (exception === null) {
    return
  }
  if (isNotFoundException(exception)) {
    onMissing()
    return
  }
  showError()
}

/** The saved task replaces its row before the list refetch answers, so a reopen reads it. */
function replaceCachedTask(queryClient: QueryClient, saved: TaskResponse): void {
  queryClient.setQueriesData<TaskResponse[]>({ queryKey: taskListsQueryKey }, (tasks) =>
    tasks?.map((task) => (task.id === saved.id ? saved : task)),
  )
}

function saveCallbacks(options: SaveCallbacksOptions): SaveCallbacks {
  return {
    onSuccess: (response) => {
      if (!options.mounted.current) {
        return
      }
      const saved = taskEditorValues(response)
      replaceCachedTask(options.queryClient, response)
      options.form.setValues(saved)
      options.form.setInitialValues(saved)
      options.onClose()
    },
    onError: (error) => {
      if (options.mounted.current) {
        handleSaveFailure(error, options.form, options.onMissing, options.showError)
      }
    },
  }
}

function useTaskEditorSave(
  task: TaskResponse,
  form: UseFormReturnType<TaskEditorValues>,
  onClose: () => void,
  onMissing: () => void,
): TaskEditorSaveModel {
  const { t } = useTranslation()
  const [saveError, setSaveError] = useState<string | null>(null)
  const update = useUpdateTask()
  const submitting = update.isPending
  const queryClient = useQueryClient()
  const mounted = useMountedRef()
  const showError = (): void => {
    setSaveError(t('tasks.editor.saveError'))
  }

  const submit = form.onSubmit((values) => {
    if (submitting || !isTaskDraftChanged(values, task)) {
      return
    }
    setSaveError(null)
    update.mutate(
      { id: task.id, request: taskUpdateRequest(values, task) },
      saveCallbacks({ mounted, form, queryClient, onClose, onMissing, showError }),
    )
  })

  const canSubmit =
    isTaskDraftChanged(form.values, task) && form.isValid() && Object.keys(form.errors).length === 0
  return { saveError, submitting, canSubmit, submit, retry: submit }
}

function deleteCallbacks(
  mounted: RefObject<boolean>,
  onClose: () => void,
  onMissing: () => void,
  showError: () => void,
): DeleteCallbacks {
  return {
    onSuccess: () => {
      if (mounted.current) {
        onClose()
      }
    },
    onError: (error) => {
      if (!mounted.current) {
        return
      }
      if (isNotFoundException(error)) {
        onMissing()
        return
      }
      showError()
    },
  }
}

function useTaskEditorDelete(
  task: TaskResponse,
  onClose: () => void,
  onMissing: () => void,
): TaskEditorDeleteModel {
  const { t } = useTranslation()
  const [deleteOpened, setDeleteOpened] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const remove = useDeleteTask()
  const mounted = useMountedRef()
  return {
    deleteOpened,
    deleteError,
    deleting: remove.isPending,
    requestDelete: () => {
      setDeleteError(null)
      setDeleteOpened(true)
    },
    cancelDelete: () => {
      setDeleteOpened(false)
    },
    confirmDelete: () => {
      setDeleteError(null)
      remove.mutate(
        task.id,
        deleteCallbacks(mounted, onClose, onMissing, () => {
          setDeleteError(t('tasks.editor.deleteError'))
        }),
      )
    },
  }
}

function useTaskEditorDiscard(
  task: TaskResponse,
  form: UseFormReturnType<TaskEditorValues>,
  onClose: () => void,
): TaskEditorDiscardModel {
  const [discardOpened, setDiscardOpened] = useState(false)
  return {
    discardOpened,
    requestClose: () => {
      if (isTaskDraftChanged(form.values, task)) {
        setDiscardOpened(true)
        return
      }
      onClose()
    },
    cancelDiscard: () => {
      setDiscardOpened(false)
    },
    discard: onClose,
  }
}

/** Reports every draft change so the host can ask before it switches tasks. */
function useDirtyReport(
  task: TaskResponse,
  form: UseFormReturnType<TaskEditorValues>,
  onDirtyChange: (dirty: boolean) => void,
): void {
  const dirty = isTaskDraftChanged(form.values, task)
  const report = useRef(onDirtyChange)
  useEffect(() => {
    report.current = onDirtyChange
  }, [onDirtyChange])
  useEffect(() => {
    report.current(dirty)
  }, [dirty])
  useEffect(
    () => () => {
      report.current(false)
    },
    [],
  )
}

/** One draft above the desktop/mobile switch; both presentations share it (ADR 0008). */
export function useTaskEditorModel(options: TaskEditorOptions): TaskEditorModel {
  const { task, onClose, onMissing, onDirtyChange } = options
  const form = useForm<TaskEditorValues>({
    initialValues: taskEditorValues(task),
    validate: schemaResolver(taskEditorSchema, { sync: true }),
    validateInputOnChange: true,
  })
  useDirtyReport(task, form, onDirtyChange)
  const save = useTaskEditorSave(task, form, onClose, onMissing)
  const deletion = useTaskEditorDelete(task, onClose, onMissing)
  const discard = useTaskEditorDiscard(task, form, onClose)

  return { ...save, ...deletion, ...discard, form }
}
