import { Tooltip } from '@mantine/core'
import { IconCalendarOff } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOOLTIP_EVENTS } from '../../../shared/ui'
import styles from '../screens.module.css'

interface TaskRowMetaLineProps {
  readonly due: string | null
  readonly tag: string | null
  readonly noDate?: boolean
}

function NoDateMark(): ReactElement {
  const { t } = useTranslation()
  const label = t('tasks.row.noDate')

  return (
    <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow>
      <span className={styles.taskNoDate} role="img" aria-label={label} tabIndex={0}>
        <IconCalendarOff size="0.875rem" aria-hidden />
      </span>
    </Tooltip>
  )
}

/** The first tag of a row and its due text, or the mark of a task without a date. */
export function TaskRowMetaLine({ due, tag, noDate = false }: TaskRowMetaLineProps): ReactElement {
  return (
    <>
      {tag === null ? null : (
        <span className={styles.taskTag} title={tag}>
          {tag}
        </span>
      )}
      {noDate ? <NoDateMark /> : null}
      {due === null ? null : <span className={styles.taskDue}>{due}</span>}
    </>
  )
}
