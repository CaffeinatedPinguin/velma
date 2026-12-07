import { Checkbox } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconRepeat } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { Recurrence, TaskPriority } from '../../../shared/api/generated/types'
import { MOBILE_QUERY } from '../model'
import styles from '../screens.module.css'

const DESKTOP_CHECKBOX_SIZE = '1rem'
const PHONE_CHECKBOX_SIZE = '1.375rem'

export interface TaskRowProps {
  readonly title: string
  readonly meta: string | null
  readonly overdue: boolean
  readonly priority: TaskPriority
  readonly recurrence: Recurrence | null
  readonly completed: boolean
  readonly pending: boolean
  readonly onToggle: () => void
}

/**
 * One compact task row: the completion box, a one-line title, the due text and
 * at most one more piece of information. The priority bar and the overdue text
 * carry the state together with the text, never colour alone (ADR 0009).
 */
export function TaskRow({
  title,
  meta,
  overdue,
  priority,
  recurrence,
  completed,
  pending,
  onToggle,
}: TaskRowProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY)
  const label = completed ? t('tasks.row.reopen', { title }) : t('tasks.row.complete', { title })

  return (
    <li className={styles.taskRow} data-overdue={overdue} data-completed={completed}>
      <span className={styles.taskPriority} data-priority={priority} aria-hidden />
      <label className={styles.taskToggle}>
        <Checkbox
          checked={completed}
          disabled={pending}
          aria-label={label}
          size={isPhone ? PHONE_CHECKBOX_SIZE : DESKTOP_CHECKBOX_SIZE}
          onChange={onToggle}
        />
      </label>
      <span className={styles.taskTitle}>{title}</span>
      <span className={styles.taskMeta} data-overdue={overdue}>
        {meta === null ? null : <span>{meta}</span>}
        {recurrence === null ? null : (
          <span className={styles.taskRepeating}>
            <IconRepeat size="0.75rem" aria-hidden />
            {t('tasks.row.repeating', { rule: t(`tasks.recurrence.${recurrence.toLowerCase()}`) })}
          </span>
        )}
      </span>
    </li>
  )
}
