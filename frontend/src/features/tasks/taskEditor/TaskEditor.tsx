import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { DiscardChangesDialog, MOBILE_QUERY } from '../../../shared/ui'
import { TaskEditorProperty } from './taskEditorModel'
import { TaskEditorDeleteDialog } from './TaskEditorDeleteDialog'
import { TaskEditorMeta } from './TaskEditorMeta'
import { TaskEditorSheets } from './TaskEditorSheets'
import { TaskEditorSurface } from './TaskEditorSurface'
import { useTaskEditorModel } from './useTaskEditor'
import type { TaskEditorModel } from './useTaskEditor'

interface TaskEditorProps {
  readonly task: TaskResponse
  readonly create: boolean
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

/** The create editor starts with the title focused, on both presentations. */
function useEditorProperty() {
  const [open, setOpen] = useState<TaskEditorProperty | null>(null)
  const route = (property: TaskEditorProperty): void => {
    setOpen(
      property === TaskEditorProperty.REMINDERS || property === TaskEditorProperty.RECURRENCE
        ? TaskEditorProperty.DUE
        : property,
    )
  }

  return {
    open,
    onOpen: route,
    onClose: () => {
      setOpen(null)
    },
  }
}

/** The desktop inspector and the phone editor, sharing one draft. */
export function TaskEditor({
  task,
  create,
  timeZone,
  today,
  onClose,
  onMissing,
  onDirtyChange,
}: TaskEditorProps): ReactElement {
  const model = useTaskEditorModel({ task, create, onClose, onMissing, onDirtyChange })
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const property = useEditorProperty()
  // The server drops the column of a changed list, so the draft must not offer
  // one until the edited list is the stored one again; create sends both.
  const columnVisible = create || model.form.values.listId === task.listId

  return (
    <>
      <TaskEditorSurface
        model={model}
        task={task}
        create={create}
        isPhone={isPhone}
        today={today}
        columnVisible={columnVisible}
        meta={<TaskEditorMeta task={create ? null : task} timeZone={timeZone} />}
        onOpen={property.onOpen}
      />
      <TaskEditorSheets
        form={model.form}
        open={property.open}
        timeZone={timeZone}
        onClose={property.onClose}
      />
      <EditorDialogs model={model} taskTitle={task.title} />
    </>
  )
}
