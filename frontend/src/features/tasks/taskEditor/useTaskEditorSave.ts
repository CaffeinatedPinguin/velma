import type { UseFormReturnType } from '@mantine/form'
import { useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { RefObject, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { applyApiException, isNotFoundException } from '../../../shared/api'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { taskListsQueryKey, useCreateTask, useUpdateTask } from '../api/tasks.queries'
import { canSaveDraft, taskCreateRequest } from './taskEditorCreateModel'
import { taskEditorValues, taskUpdateRequest } from './taskEditorModel'
import type { TaskEditorValues } from './taskEditorModel'

export interface TaskEditorSaveModel {
  readonly saveError: string | null
  readonly submitting: boolean
  readonly canSubmit: boolean
  readonly submit: (event?: SyntheticEvent<HTMLFormElement>) => void
  readonly retry: () => void
}

export interface TaskEditorSaveOptions {
  readonly create: boolean
  readonly onClose: () => void
  readonly onMissing: () => void
}

interface SaveCallbacks {
  readonly onSuccess: (response: TaskResponse) => void
  readonly onError: (error: unknown) => void
}

interface SaveCallbacksOptions {
  readonly mounted: RefObject<boolean>
  readonly form: UseFormReturnType<TaskEditorValues>
  readonly queryClient: QueryClient
  readonly create: boolean
  readonly onClose: () => void
  readonly onMissing: () => void
  readonly showError: () => void
}

/** A response for a task the editor no longer shows must not touch the new one. */
export function useMountedRef(): RefObject<boolean> {
  const mounted = useRef(true)

  useEffect(() => {
    // StrictMode runs the cleanup once before the real mount, so set it back.
    mounted.current = true

    return () => {
      mounted.current = false
    }
  }, [])

  return mounted
}

function handleSaveFailure(
  error: unknown,
  form: UseFormReturnType<TaskEditorValues>,
  options: SaveCallbacksOptions,
): void {
  const exception = applyApiException(form, error)

  if (exception === null) {
    return
  }

  // A create has no stored task to lose: a missing list or tag is a save error,
  // so the form keeps the typed data instead of closing as an edited task does.
  if (isNotFoundException(exception) && !options.create) {
    options.onMissing()

    return
  }

  options.showError()
}

/** The saved task replaces its row before the list refetch answers, so a reopen reads it. */
function replaceCachedTask(queryClient: QueryClient, saved: TaskResponse): void {
  queryClient.setQueriesData<TaskResponse[]>({ queryKey: taskListsQueryKey }, (tasks) =>
    tasks?.map((task) => (task.id === saved.id ? saved : task)),
  )
}

function failureHandler(options: SaveCallbacksOptions): (error: unknown) => void {
  return (error) => {
    if (options.mounted.current) {
      handleSaveFailure(error, options.form, options)
    }
  }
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
    onError: failureHandler(options),
  }
}

/** A created task has no cached row to replace; the invalidation refreshes every view. */
function createCallbacks(options: SaveCallbacksOptions): SaveCallbacks {
  return {
    onSuccess: () => {
      if (options.mounted.current) {
        options.onClose()
      }
    },
    onError: failureHandler(options),
  }
}

function isSubmitEnabled(
  form: UseFormReturnType<TaskEditorValues>,
  task: TaskResponse,
  create: boolean,
): boolean {
  return (
    canSaveDraft(form.values, task, create) &&
    form.isValid() &&
    Object.keys(form.errors).length === 0
  )
}

export function useTaskEditorSave(
  task: TaskResponse,
  form: UseFormReturnType<TaskEditorValues>,
  options: TaskEditorSaveOptions,
): TaskEditorSaveModel {
  const { t } = useTranslation()
  const [saveError, setSaveError] = useState<string | null>(null)
  const update = useUpdateTask()
  const creation = useCreateTask()
  const submitting = options.create ? creation.isPending : update.isPending
  const queryClient = useQueryClient()
  const mounted = useMountedRef()
  const callbacks = {
    mounted,
    form,
    queryClient,
    create: options.create,
    onClose: options.onClose,
    onMissing: options.onMissing,
    showError: () => {
      setSaveError(t('tasks.editor.saveError'))
    },
  }
  const submit = form.onSubmit((values) => {
    if (submitting || !canSaveDraft(values, task, options.create)) {
      return
    }

    setSaveError(null)
    if (options.create) {
      creation.mutate(taskCreateRequest(values), createCallbacks(callbacks))

      return
    }

    update.mutate(
      { id: task.id, request: taskUpdateRequest(values, task) },
      saveCallbacks(callbacks),
    )
  })
  const canSubmit = isSubmitEnabled(form, task, options.create)

  return { saveError, submitting, canSubmit, submit, retry: submit }
}
