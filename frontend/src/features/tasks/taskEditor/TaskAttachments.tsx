import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { Attachments, inspectorStyles } from '../../../shared/ui'
import { useTaskAttachmentOperations } from '../api/taskAttachments.queries'

interface TaskAttachmentsProps {
  readonly task: TaskResponse
  readonly readOnly?: boolean | undefined
}

function isArchived(task: TaskResponse): boolean {
  return task.archivedAt !== null && task.archivedAt !== undefined
}

/** Saved at once, apart from the task form; remount per task through `key` at the call site. */
export function TaskAttachments({ task, readOnly }: TaskAttachmentsProps): ReactElement {
  const { t } = useTranslation()
  const operations = useTaskAttachmentOperations(task.id)

  return (
    <div className={inspectorStyles.attachments}>
      <Attachments
        operations={operations}
        readOnly={readOnly}
        canAdd={!isArchived(task)}
        addDisabledReason={t('tasks.editor.archivedHint')}
      />
    </div>
  )
}
