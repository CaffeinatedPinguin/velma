import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { AppDialog, DiscardChangesDialog } from '../../../shared/ui'
import { useTaskListEditorModel } from './useTaskListEditor'
import { TaskListEditorForm } from './TaskListEditorForm'

interface TaskListEditorProps {
  readonly list: TaskListResponse | null
  readonly onClose: () => void
  readonly onMissing: () => void
}

// The single owner of the draft above the desktop/phone switch (ADR 0008).
export function TaskListEditor({ list, onClose, onMissing }: TaskListEditorProps): ReactElement {
  const { t } = useTranslation()
  const model = useTaskListEditorModel({ list, onClose, onMissing })

  return (
    <>
      <AppDialog
        title={model.isEditing ? t('tasks.editTitle') : t('tasks.newList')}
        onClose={model.requestClose}
        compact
      >
        <TaskListEditorForm model={model} />
      </AppDialog>
      {model.discardOpened ? (
        <DiscardChangesDialog onCancel={model.dismissDiscard} onDiscard={onClose} />
      ) : null}
    </>
  )
}
