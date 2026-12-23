import { CopyButton, Text } from '@mantine/core'
import { IconCheck, IconCopy } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { TooltipActionIcon } from '../../../shared/ui'
import { inspectorStyles as styles } from '../../../shared/ui'

const ICON_SIZE = '0.875rem'
const SHORT_ID_LENGTH = 8
const CREATED_FORMAT: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' }

interface TaskEditorMetaProps {
  /** Null while the task is being created. */
  readonly task: TaskResponse | null
  readonly timeZone: string
}

/** A quiet line about the edited task: its short id (the full one is copied) and its age. */
export function TaskEditorMeta({ task, timeZone }: TaskEditorMetaProps): ReactElement {
  const { t, i18n } = useTranslation()

  if (task === null) {
    return <div className={styles.meta}>{t('tasks.editor.unsaved')}</div>
  }

  const created = new Intl.DateTimeFormat(i18n.language, {
    ...CREATED_FORMAT,
    timeZone,
  }).format(new Date(task.createdAt))

  return (
    <div className={styles.meta}>
      <Text span inherit title={task.id}>
        {t('tasks.editor.id', { id: task.id.slice(0, SHORT_ID_LENGTH) })}
      </Text>
      <CopyButton value={task.id}>
        {({ copied, copy }) => (
          <TooltipActionIcon
            variant="subtle"
            color="gray"
            size="sm"
            label={copied ? t('tasks.editor.idCopied') : t('tasks.editor.copyId')}
            onClick={copy}
          >
            {copied ? (
              <IconCheck size={ICON_SIZE} aria-hidden />
            ) : (
              <IconCopy size={ICON_SIZE} aria-hidden />
            )}
          </TooltipActionIcon>
        )}
      </CopyButton>
      <span aria-hidden>·</span>
      <Text span inherit>
        {t('tasks.editor.created', { date: created })}
      </Text>
    </div>
  )
}
