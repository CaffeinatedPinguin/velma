import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import {
  inspectorStyles as styles,
  MOBILE_QUERY,
  PreviewFooter,
  useOpenFocus,
} from '../../../shared/ui'
import { TaskDeleteDialog } from '../view/TaskDeleteDialog'
import { EditorHeader } from './TaskEditorHeader'
import { TaskAttachments } from './TaskAttachments'
import { TaskEditorMeta } from './TaskEditorMeta'
import { taskEditorValues } from './taskEditorModel'
import { usePropertyDescriptors } from './usePropertyDescriptors'

interface TaskPreviewProps {
  readonly task: TaskResponse
  readonly timeZone: string
  readonly today: string
  readonly onEdit: () => void
  readonly onClose: () => void
}

/** Only what the task has: an unset property is not worth a chip here. */
function PreviewProperties({
  task,
  today,
}: {
  readonly task: TaskResponse
  readonly today: string
}) {
  const descriptors = usePropertyDescriptors({
    values: taskEditorValues(task),
    errors: {},
    today,
    columnVisible: true,
  }).filter((descriptor) => descriptor.set && descriptor.value !== null)

  if (descriptors.length === 0) {
    return null
  }

  return (
    <dl className={styles.previewProperties}>
      {descriptors.map((descriptor) => (
        <div
          key={descriptor.property}
          className={styles.previewProperty}
          data-priority={descriptor.priority ?? undefined}
        >
          <dt title={descriptor.label}>
            <span className={styles.propertyIcon}>{descriptor.icon}</span>
            {descriptor.label}
          </dt>
          <dd>{descriptor.value}</dd>
        </div>
      ))}
    </dl>
  )
}

type PreviewBodyProps = Pick<TaskPreviewProps, 'task' | 'today' | 'onClose' | 'onEdit'> & {
  readonly onDelete: () => void
}

function PreviewBody({ task, today, onDelete, onClose, onEdit }: PreviewBodyProps): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.body}>
      <div className={styles.scroll}>
        <h4 className={styles.previewTitle}>{task.title}</h4>
        {task.description ? <p className={styles.previewText}>{task.description}</p> : null}
        <PreviewProperties task={task} today={today} />
        <TaskAttachments key={task.id} task={task} readOnly />
      </div>
      <PreviewFooter
        deleteLabel={t('tasks.editor.delete')}
        onDelete={onDelete}
        onClose={onClose}
        onEdit={onEdit}
      />
    </div>
  )
}

/** An opened task is read first; "Edytuj" turns it into the form. */
export function TaskPreview(props: TaskPreviewProps): ReactElement {
  const { task, timeZone, onClose } = props
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const section = useOpenFocus()
  const [deleting, setDeleting] = useState(false)
  const title = t('tasks.editor.previewTitle')
  const meta = <TaskEditorMeta task={task} timeZone={timeZone} />
  const askDelete = (): void => {
    setDeleting(true)
  }

  return (
    <section ref={section} tabIndex={-1} className={styles.editor} aria-label={title}>
      <EditorHeader
        title={title}
        isPhone={isPhone}
        create={false}
        preview
        meta={meta}
        onClose={onClose}
        onDelete={askDelete}
      />
      {isPhone ? meta : null}
      <PreviewBody {...props} onDelete={askDelete} />
      {deleting ? (
        <TaskDeleteDialog
          task={task}
          onClose={() => {
            setDeleting(false)
          }}
          onDeleted={onClose}
        />
      ) : null}
    </section>
  )
}
