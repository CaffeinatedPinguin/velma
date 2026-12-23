import { Group, Text, UnstyledButton } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../../due.module.css'
import { formatDueDate, formatDueDateRange } from '../dueFormat'
import type { DueDraftModel } from '../useDueDraft'

interface DueTileProps {
  readonly title: string
  readonly value: string
  readonly detail: string
  readonly set: boolean
  readonly onClick: () => void
}

function DueTile({ title, value, detail, set, onClick }: DueTileProps): ReactElement {
  return (
    <UnstyledButton className={styles.tile} data-set={set} onClick={onClick}>
      <Group justify="space-between" gap="xs">
        <Text size="xs" fw={600} c="dimmed">
          {title}
        </Text>
        <Text size="xs" c="dimmed" aria-hidden>
          ›
        </Text>
      </Group>
      <Text fw={600} c="var(--app-color-text-heading)">
        {value}
      </Text>
      <Text size="xs" c="dimmed">
        {detail}
      </Text>
    </UnstyledButton>
  )
}

function dateValue(model: DueDraftModel, locale: string): string {
  const { startDate, endDate } = model.draft

  if (startDate === null) {
    return ''
  }

  if (endDate !== null && endDate !== startDate) {
    return formatDueDateRange(startDate, endDate, locale)
  }

  return formatDueDate(startDate, locale)
}

function timeValue(model: DueDraftModel, allDay: string): string {
  const { startTime, endTime } = model.draft

  if (startTime === null) {
    return allDay
  }

  return endTime === null ? startTime : `${startTime}–${endTime}`
}

function timeDetail(model: DueDraftModel, labels: readonly [string, string, string]): string {
  const { startTime, endTime } = model.draft

  if (startTime === null) {
    return labels[0]
  }

  return endTime === null ? labels[1] : labels[2]
}

interface DueTilesProps {
  readonly model: DueDraftModel
  readonly locale: string
  readonly onOpenDate: () => void
  readonly onOpenTime: () => void
}

export function DueTiles({ model, locale, onOpenDate, onOpenTime }: DueTilesProps): ReactElement {
  const { t } = useTranslation()
  const { startDate, endDate, startTime } = model.draft
  const dateRange = endDate !== null && endDate !== startDate

  return (
    <Group grow align="stretch" gap="sm" className={styles.tiles}>
      <DueTile
        title={t('tasks.due.date')}
        value={startDate === null ? t('tasks.due.pickDate') : dateValue(model, locale)}
        detail={dateRange ? t('tasks.due.dateRange') : t('tasks.due.singleDay')}
        set={startDate !== null}
        onClick={onOpenDate}
      />
      <DueTile
        title={t('tasks.due.time')}
        value={timeValue(model, t('tasks.due.allDay'))}
        detail={timeDetail(model, [
          t('tasks.due.noTime'),
          t('tasks.due.hourOfDue'),
          t('tasks.due.timeRange'),
        ])}
        set={startTime !== null}
        onClick={onOpenTime}
      />
    </Group>
  )
}
