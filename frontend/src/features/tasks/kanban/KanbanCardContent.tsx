import { IconRepeat } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { formatTaskDue } from '../due/dueFormat'
import { TaskPriorityMark } from '../rows/TaskPriorityMark'
import { visibleTagNames } from './model'
import styles from './kanban.module.css'

interface KanbanCardContentProps {
  readonly task: TaskResponse
  readonly tagNames: ReadonlyMap<string, string>
  readonly today: string
}

function TagsLine({ names }: { readonly names: readonly string[] }): ReactElement | null {
  if (names.length === 0) {
    return null
  }

  return (
    <span className={styles.tags}>
      {names.map((name) => (
        <span key={name} className={styles.tag}>
          {name}
        </span>
      ))}
    </span>
  )
}

/**
 * The card body of the mockup: a two-line title, the due text, the priority
 * text mark, the recurrence mark and at most two tag names.
 */
export function KanbanCardContent({ task, tagNames, today }: KanbanCardContentProps): ReactElement {
  const { t, i18n } = useTranslation()
  const due = formatTaskDue(task, today, i18n.language)
  const tags = visibleTagNames(task.tagIds, tagNames)
  const recurrence = task.recurrence ?? null
  const rule = recurrence === null ? null : t(`tasks.recurrence.${recurrence.toLowerCase()}`)
  const repeating = rule === null ? null : t('tasks.row.repeating', { rule })

  return (
    <div>
      <span className={styles.cardTitle}>{task.title}</span>
      <div className={styles.cardMeta}>
        <TaskPriorityMark priority={task.priority} dot />
        {due === null ? null : (
          <span className={styles.due} data-overdue={task.overdue || undefined}>
            {due}
          </span>
        )}
        {repeating === null ? null : (
          <span className={styles.recurrence} title={repeating}>
            <IconRepeat size="0.75rem" aria-label={repeating} />
            {rule}
          </span>
        )}
        <TagsLine names={tags.visible} />
        {tags.hidden === 0 ? null : (
          <span className={styles.tag}>{t('tasks.kanban.tagMore', { count: tags.hidden })}</span>
        )}
      </div>
    </div>
  )
}
