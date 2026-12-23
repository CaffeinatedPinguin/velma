import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { Text } from '@mantine/core'
import type { CSSProperties, ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { POINTER_DRAG_DISTANCE_PX } from '../model'
import { boardCollisionFor } from './collision'
import { KanbanCardPreview } from './KanbanCardPreview'
import { KanbanColumn } from './KanbanColumn'
import type { KanbanColumnHandlers, KanbanColumnView } from './KanbanColumn'
import { KanbanCompleted } from './KanbanCompleted'
import { KanbanPhone } from './KanbanPhone'
import { KanbanToolbar } from './KanbanToolbar'
import type { ActiveCard } from './useActiveCard'
import { useActiveCard } from './useActiveCard'
import type { KanbanBoardData } from './useKanbanBoard'
import type { KanbanCardActions } from './KanbanCard'
import type { KanbanColumnActions } from './KanbanColumnMenu'
import { useBoardNoColumn } from './useNoColumnVisibility'
import type { NoColumnVisibility } from './useNoColumnVisibility'
import styles from './kanban.module.css'

export interface KanbanBoardHandlers {
  readonly column: KanbanColumnActions
  readonly card: KanbanCardActions
  readonly onAddColumn: () => void
  readonly onDrop: (activeId: string, overId: string) => void
}

interface KanbanBoardViewProps {
  readonly listId: string
  readonly data: KanbanBoardData
  readonly today: string
  readonly precisePointer: boolean
  readonly isPhone: boolean
  readonly pending: boolean
  readonly handlers: KanbanBoardHandlers
}

interface DesktopBoardProps {
  readonly view: KanbanColumnView
  readonly handlers: KanbanBoardHandlers
}

interface BoardGridProps {
  readonly view: KanbanColumnView
  readonly handlers: KanbanColumnHandlers
  readonly noColumn: NoColumnVisibility
}

interface BoardOverlayProps {
  readonly active: ActiveCard | null
  readonly tagNames: ReadonlyMap<string, string>
  readonly today: string
}

/** The system "Bez kolumny" column is always last; a real column before it is the last. */
const LAST_REAL_COLUMN_OFFSET = 2

/** A pointer drag for the mouse and the keyboard path dnd-kit documents. */
function useBoardSensors(): ReturnType<typeof useSensors> {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: POINTER_DRAG_DISTANCE_PX } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
}

function dropCard(event: DragEndEvent, onDrop: KanbanBoardHandlers['onDrop']): void {
  if (event.over !== null) {
    onDrop(String(event.active.id), String(event.over.id))
  }
}

/**
 * The width-matched card that follows the pointer while it is over the board.
 * No drop animation: it would fly back to the place the card just left, because
 * the board moves the card only after the drop.
 */
function BoardOverlay({ active, tagNames, today }: BoardOverlayProps): ReactElement {
  const style: CSSProperties = active?.width === undefined ? {} : { width: active.width }

  return (
    <DragOverlay style={style} dropAnimation={null}>
      {active === null ? null : (
        <KanbanCardPreview task={active.task} tagNames={tagNames} today={today} />
      )}
    </DragOverlay>
  )
}

/** One row of droppable columns; the card list of every column is sortable. */
function BoardGrid({ view, handlers, noColumn }: BoardGridProps): ReactElement {
  return (
    <div className={styles.board} data-wide>
      {view.columns.map((column, index) =>
        column.system && !noColumn.shown ? null : (
          <KanbanColumn
            key={column.id}
            column={column}
            isFirst={index === 0}
            isLast={index === view.columns.length - LAST_REAL_COLUMN_OFFSET}
            view={view}
            handlers={handlers}
            onHide={column.system && view.columns.length > 1 ? noColumn.hide : undefined}
          />
        ),
      )}
    </div>
  )
}

/** The desktop grid: one draggable row of columns, the overlay, completed section. */
function DesktopBoard({ view, handlers }: DesktopBoardProps): ReactElement {
  const { t } = useTranslation()
  const sensors = useBoardSensors()
  const drag = useActiveCard(view.columns)
  const columnHandlers: KanbanColumnHandlers = { column: handlers.column, card: handlers.card }
  const hasColumns = view.columns.some((column) => !column.system)
  const noColumn = useBoardNoColumn(view)
  const onDragEnd = (event: DragEndEvent): void => {
    drag.clear()
    dropCard(event, handlers.onDrop)
  }

  return (
    <div className={styles.root}>
      {hasColumns ? null : (
        <Text size="sm" c="dimmed">
          {t('tasks.kanban.emptyColumnsHint')}
        </Text>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={boardCollisionFor(view.columns)}
        onDragStart={drag.start}
        onDragCancel={drag.clear}
        onDragEnd={onDragEnd}
      >
        <div className={styles.boardRow}>
          <BoardGrid view={view} handlers={columnHandlers} noColumn={noColumn} />
          <KanbanToolbar
            onAddColumn={handlers.onAddColumn}
            hasColumns={hasColumns}
            hiddenNoColumn={
              noColumn.shown ? null : { count: noColumn.count, onShow: noColumn.show }
            }
          />
        </div>
        <BoardOverlay active={drag.active} tagNames={view.tagNames} today={view.today} />
      </DndContext>
    </div>
  )
}

/** The desktop grid and the phone preview share one read model and one card rendering. */
export function KanbanBoardView({
  listId,
  data,
  today,
  precisePointer,
  isPhone,
  pending,
  handlers,
}: KanbanBoardViewProps): ReactElement {
  const view: KanbanColumnView = {
    listId,
    columns: data.columns,
    tagNames: data.tagNames,
    today,
    precisePointer,
    pending,
  }

  if (isPhone) {
    return <KanbanPhone columns={data.columns} tagNames={data.tagNames} today={today} />
  }

  return (
    <>
      <DesktopBoard view={view} handlers={handlers} />
      <KanbanCompleted
        tasks={data.completed}
        status={data.completedStatus}
        onRetry={data.retryCompleted}
      />
    </>
  )
}
