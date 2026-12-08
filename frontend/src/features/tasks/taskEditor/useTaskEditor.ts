import { schemaResolver, useForm } from '@mantine/form'
import type { UseFormReturnType } from '@mantine/form'
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { useDeleteTask } from '../api/taskCommands.queries'
import { isDraftDirty } from './taskEditorCreateModel'
import { taskEditorSchema, taskEditorValues } from './taskEditorModel'
import type { TaskEditorValues } from './taskEditorModel'
import { useMountedRef, useTaskEditorSave } from './useTaskEditorSave'
import type { TaskEditorSaveModel, TaskEditorSaveOptions } from './useTaskEditorSave'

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
  readonly create: boolean
  readonly onClose: () => void
  readonly onMissing: () => void
  readonly onDirtyChange: (dirty: boolean) => void
}

interface DeleteCallbacks {
  readonly onSuccess: () => void
  readonly onError: (error: unknown) => void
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
  options: TaskEditorSaveOptions,
): TaskEditorDiscardModel {
  const [discardOpened, setDiscardOpened] = useState(false)
  return {
    discardOpened,
    requestClose: () => {
      if (isDraftDirty(form.values, task, options.create)) {
        setDiscardOpened(true)
        return
      }
      options.onClose()
    },
    cancelDiscard: () => {
      setDiscardOpened(false)
    },
    discard: options.onClose,
  }
}

/** Reports every draft change so the host can ask before it switches tasks. */
interface DirtyReportOptions {
  readonly create: boolean
  readonly onDirtyChange: (dirty: boolean) => void
}

function useDirtyReport(
  task: TaskResponse,
  form: UseFormReturnType<TaskEditorValues>,
  options: DirtyReportOptions,
): void {
  const dirty = isDraftDirty(form.values, task, options.create)
  const report = useRef(options.onDirtyChange)
  useEffect(() => {
    report.current = options.onDirtyChange
  }, [options.onDirtyChange])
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
  const { task, create, onClose, onMissing, onDirtyChange } = options
  const form = useForm<TaskEditorValues>({
    initialValues: taskEditorValues(task),
    validate: schemaResolver(taskEditorSchema, { sync: true }),
    validateInputOnChange: true,
  })
  const saveOptions = { create, onClose, onMissing }
  useDirtyReport(task, form, { create, onDirtyChange })
  const save = useTaskEditorSave(task, form, saveOptions)
  const deletion = useTaskEditorDelete(task, onClose, onMissing)
  const discard = useTaskEditorDiscard(task, form, saveOptions)

  return { ...save, ...deletion, ...discard, form }
}
