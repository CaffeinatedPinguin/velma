import { Alert } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { PRECISE_POINTER_QUERY } from '../model'
import { DayDragArea } from './DayDragArea'
import { DragHint } from './DragHint'
import { sortByDay } from './dayOrder'
import { SortableTaskItemRow } from './SortableTaskItemRow'
import { TaskGroupCard } from './TaskGroupCard'
import type { TaskRowToggles } from './useTaskRowToggles'
import { useDayDrag } from './useDayDrag'

/** What every task row of a day view shares. */
export interface DayRowContext {
  readonly today: string
  readonly toggles: TaskRowToggles
  readonly onOpen: (task: TaskResponse) => void
  readonly onDelete: (task: TaskResponse) => void
  /** The ids marked as waiting on the day without any date. */
  readonly undated?: ReadonlySet<string>
}

interface DayTaskCardProps {
  readonly title: string
  readonly count: number
  readonly tasks: readonly TaskResponse[]
  readonly row: DayRowContext
  readonly overdue?: boolean
  readonly action?: ReactNode
  /** Rows without a manual order, such as occurrences; they follow the tasks. */
  readonly children?: ReactNode
}

/**
 * One group of a day view: its tasks can be dragged into the person's own order,
 * across lists, with the same pointer rules as the list screen (ADR 0008).
 */
export function DayTaskCard(props: DayTaskCardProps): ReactElement {
  const { t } = useTranslation()
  const precisePointer = useMediaQuery(PRECISE_POINTER_QUERY, false, {
    getInitialValueInEffect: false,
  })
  const tasks = sortByDay(props.tasks)
  const { drag, pending, failed } = useDayDrag(tasks, precisePointer)
  const hint = precisePointer && tasks.length > 1 ? <DragHint /> : undefined

  return (
    <>
      {failed ? (
        <Alert color="red" role="alert">
          {t('tasks.dayOrderError')}
        </Alert>
      ) : null}
      <DayDragArea drag={drag} ids={tasks.map((task) => task.id)}>
        <TaskGroupCard
          title={props.title}
          count={props.count}
          overdue={props.overdue === true}
          action={props.action ?? hint}
        >
          {tasks.map((task) => (
            <SortableTaskItemRow
              key={task.id}
              task={task}
              row={props.row}
              precisePointer={precisePointer}
              disabled={pending}
            />
          ))}
          {props.children}
        </TaskGroupCard>
      </DayDragArea>
    </>
  )
}
