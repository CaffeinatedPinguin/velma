import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { DiscardChangesDialog, MOBILE_QUERY } from '../../../shared/ui'
import { TaskEditorProperty } from './taskEditorModel'
import { TaskEditorDeleteDialog } from './TaskEditorDeleteDialog'
import { TaskEditorSheets } from './TaskEditorSheets'
import { TaskEditorSurface } from './TaskEditorSurface'
import { useTaskEditorModel } from './useTaskEditor'
import type { TaskEditorModel } from './useTaskEditor'

interface TaskEditorProps {
  readonly task: TaskResponse
  readonly timeZone: string
  readonly today: string
  readonly onClose: () => void
  readonly onMissing: () => void
  readonly onDirtyChange: (dirty: boolean) => void
}

function EditorDialogs({
  model,
  taskTitle,
}: {
  readonly model: TaskEditorModel
  readonly taskTitle: string
}): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      {model.deleteOpened ? (
        <TaskEditorDeleteDialog
          title={t('tasks.editor.deleteTitle', { title: taskTitle })}
          error={model.deleteError}
          pending={model.deleting}
          onClose={model.cancelDelete}
          onConfirm={model.confirmDelete}
        />
      ) : null}
      {model.discardOpened ? (
        <DiscardChangesDialog onCancel={model.cancelDiscard} onDiscard={model.discard} />
      ) : null}
    </>
  )
}

/** The desktop inspector and the phone editor, sharing one draft. */
export function TaskEditor({
  task,
  timeZone,
  today,
  onClose,
  onMissing,
  onDirtyChange,
}: TaskEditorProps): ReactElement {
  const model = useTaskEditorModel({ task, onClose, onMissing, onDirtyChange })
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const [open, setOpen] = useState<TaskEditorProperty | null>(null)
  const routeProperty = (property: TaskEditorProperty): void => {
    setOpen(
      property === TaskEditorProperty.REMINDERS || property === TaskEditorProperty.RECURRENCE
        ? TaskEditorProperty.DUE
        : property,
    )
  }

  return (
    <>
      <TaskEditorSurface model={model} isPhone={isPhone} today={today} onOpen={routeProperty} />
      <TaskEditorSheets
        form={model.form}
        open={open}
        timeZone={timeZone}
        onClose={() => {
          setOpen(null)
        }}
      />
      <EditorDialogs model={model} taskTitle={task.title} />
    </>
  )
}
