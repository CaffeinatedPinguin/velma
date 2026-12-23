import { Alert, Button, Stack } from '@mantine/core'
import { useLocalStorage, useMediaQuery } from '@mantine/hooks'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useBusinessDate } from '../../../shared/date'
import { MOBILE_QUERY, PRECISE_POINTER_QUERY, TaskListsStatus } from '../model'
import { TaskListRetryAlert } from '../page/TaskListRetryAlert'
import { TaskSearchLink } from '../rows/TaskSearchLink'
import { TaskToggleAlert } from '../rows/TaskToggleAlert'
import { PageHeader } from '../../../shared/ui'
import { TaskCountText } from '../rows/TaskCountText'
import { KanbanBoardView } from './KanbanBoardView'
import type { KanbanBoardHandlers } from './KanbanBoardView'
import { KanbanDialogs } from './KanbanDialogs'
import { KanbanSkeleton } from './KanbanSkeleton'
import { looseOrderAfterMove } from './model'
import { useKanbanBoard } from './useKanbanBoard'
import type { KanbanBoardData } from './useKanbanBoard'
import { useKanbanHandlers } from './useKanbanHandlers'
import type { KanbanHandlersModel } from './useKanbanHandlers'
import { useKanbanMove } from './useKanbanMove'
import type { KanbanMoveModel } from './useKanbanMove'
import styles from './kanban.module.css'

export interface KanbanBoardProps {
  readonly listId: string
  readonly timeZone: string
  readonly title: string
  readonly headerAction?: ReactNode
}

function countCards(columns: KanbanBoardData['columns']): number {
  return columns.reduce((total, column) => total + column.cards.length, 0)
}

function cardIds(columns: KanbanBoardData['columns']): ReadonlySet<string> {
  return new Set(columns.flatMap((column) => column.cards.map((card) => card.id)))
}

interface BoardStatusProps {
  readonly listId: string
  readonly data: KanbanBoardData
  readonly move: KanbanMoveModel
  readonly today: string
  readonly isPhone: boolean
  readonly precisePointer: boolean
  readonly pending: boolean
  readonly handlers: KanbanBoardHandlers
}

/** The loading skeleton, the never-loaded error or the board itself. */
function BoardStatus({
  listId,
  data,
  move,
  today,
  isPhone,
  precisePointer,
  pending,
  handlers,
}: BoardStatusProps): ReactElement {
  const { t } = useTranslation()

  if (data.status === TaskListsStatus.ERROR) {
    return (
      <Alert color="red" title={t('tasks.kanban.loadError')}>
        <Button variant="default" onClick={data.retry}>
          {t('common.tryAgain')}
        </Button>
      </Alert>
    )
  }

  if (data.status === TaskListsStatus.LOADING) {
    return <KanbanSkeleton />
  }

  return (
    <KanbanBoardView
      listId={listId}
      data={data}
      today={today}
      precisePointer={precisePointer}
      isPhone={isPhone}
      pending={pending || move.pending}
      handlers={handlers}
    />
  )
}

interface BoardAlertsProps {
  readonly model: KanbanHandlersModel
  readonly move: KanbanMoveModel
}

/** Every failed write keeps its retry above the board, like the list screen. */
function BoardAlerts({ model, move }: BoardAlertsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      {move.failure ? (
        <TaskListRetryAlert
          message={t('tasks.kanban.moveError')}
          retryLabel={t('tasks.kanban.retryMove')}
          pending={move.pending}
          onRetry={move.retry}
        />
      ) : null}
      {model.columnMove.failure ? (
        <TaskListRetryAlert
          message={t('tasks.kanban.columnOrderError')}
          retryLabel={t('tasks.kanban.retryColumnOrder')}
          pending={model.columnMove.pending}
          onRetry={model.columnMove.retry}
        />
      ) : null}
      <TaskToggleAlert toggles={model.toggles} />
    </>
  )
}

function useOrderedBoard(listId: string): { data: KanbanBoardData; move: KanbanMoveModel } {
  const [stored, setOrder] = useLocalStorage<string[]>({
    key: `velma.kanban.looseOrder.${listId}`,
    defaultValue: [],
    getInitialValueInEffect: false,
  })
  const order = Array.isArray(stored) ? stored : []
  const data = useKanbanBoard(listId, order)
  const move = useKanbanMove(cardIds(data.columns), (intent) => {
    if (intent.columnId !== null && !order.includes(intent.taskId)) {
      return undefined
    }

    setOrder(looseOrderAfterMove(data.columns, intent))

    return () => {
      setOrder(order)
    }
  })

  return { data, move }
}

/** The board screen: the header with the view switch, data and the dialogs. */
export function KanbanBoard({
  listId,
  timeZone,
  title,
  headerAction,
}: KanbanBoardProps): ReactElement {
  const { data, move } = useOrderedBoard(listId)
  const today = useBusinessDate(timeZone)
  const isPhone = useMediaQuery(MOBILE_QUERY)
  const precisePointer = useMediaQuery(PRECISE_POINTER_QUERY)
  const model = useKanbanHandlers({ listId, data, move })

  return (
    <Stack gap="md" className={styles.root}>
      <PageHeader
        title={title}
        titleAction={<TaskSearchLink listId={listId} />}
        meta={
          data.status === TaskListsStatus.READY ? (
            <TaskCountText count={countCards(data.columns)} />
          ) : null
        }
        action={headerAction}
      />
      <BoardAlerts model={model} move={move} />
      <BoardStatus
        listId={listId}
        data={data}
        move={move}
        today={today}
        isPhone={isPhone}
        precisePointer={precisePointer}
        pending={model.pending}
        handlers={model.handlers}
      />
      <KanbanDialogs listId={listId} state={model.dialog} onClose={model.closeDialog} />
    </Stack>
  )
}
