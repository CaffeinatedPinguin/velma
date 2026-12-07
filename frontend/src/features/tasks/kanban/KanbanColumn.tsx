import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Group, Text, Title } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { KanbanColumnResponse } from '../../../shared/api/generated/types'
import { KanbanAddTask } from './KanbanAddTask'
import { KanbanCard } from './KanbanCard'
import type { KanbanCardActions } from './KanbanCard'
import { KanbanColumnMenu } from './KanbanColumnMenu'
import type { KanbanColumnActions } from './KanbanColumnMenu'
import { droppableId } from './model'
import type { BoardColumn } from './model'
import styles from './kanban.module.css'

export interface KanbanColumnHandlers {
  readonly column: KanbanColumnActions
  readonly card: KanbanCardActions
}

export interface KanbanColumnView {
  readonly listId: string
  readonly columns: readonly BoardColumn[]
  readonly tagNames: ReadonlyMap<string, string>
  readonly today: string
  readonly precisePointer: boolean
  readonly pending: boolean
}

interface KanbanColumnProps {
  readonly column: BoardColumn
  readonly isFirst: boolean
  readonly isLast: boolean
  readonly view: KanbanColumnView
  readonly handlers: KanbanColumnHandlers
}

interface ColumnCardsProps {
  readonly column: BoardColumn
  readonly view: KanbanColumnView
  readonly actions: KanbanCardActions
}

interface ColumnHeaderProps {
  readonly column: BoardColumn
  readonly name: string
  readonly isFirst: boolean
  readonly isLast: boolean
  readonly actions: KanbanColumnActions
}

function rawColumn(column: BoardColumn): KanbanColumnResponse {
  return { id: column.id, name: column.name, position: column.position }
}

function ColumnHeader({ column, name, isFirst, isLast, actions }: ColumnHeaderProps): ReactElement {
  return (
    <Group gap="xs" wrap="nowrap" className={styles.columnHeader}>
      <Title order={3} size="h5">
        {name}
      </Title>
      <Text size="sm" c="dimmed">
        {column.cards.length}
      </Text>
      {column.system ? null : (
        <KanbanColumnMenu
          column={rawColumn(column)}
          isFirst={isFirst}
          isLast={isLast}
          actions={actions}
        />
      )}
    </Group>
  )
}

function ColumnCards({ column, view, actions }: ColumnCardsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <SortableContext
      items={column.cards.map((card) => card.id)}
      strategy={verticalListSortingStrategy}
    >
      <ul className={styles.cards}>
        {column.cards.length === 0 ? (
          <li className={styles.emptyColumn}>{t('tasks.kanban.emptyColumn')}</li>
        ) : (
          column.cards.map((card) => (
            <KanbanCard
              key={card.id}
              task={card}
              columns={view.columns}
              tagNames={view.tagNames}
              today={view.today}
              precisePointer={view.precisePointer}
              pending={view.pending}
              actions={actions}
            />
          ))
        )}
      </ul>
    </SortableContext>
  )
}

/** One board column: header with its menu, the sortable cards and the add form. */
export function KanbanColumn({
  column,
  isFirst,
  isLast,
  view,
  handlers,
}: KanbanColumnProps): ReactElement {
  const { t } = useTranslation()
  const name = column.system ? t('tasks.kanban.noColumn') : column.name
  const { setNodeRef, isOver } = useDroppable({ id: droppableId(column.system ? null : column.id) })

  return (
    <section
      ref={setNodeRef}
      className={styles.column}
      data-system={column.system || undefined}
      data-over={isOver || undefined}
      aria-label={t('tasks.kanban.columnRegion', { name })}
    >
      <ColumnHeader
        column={column}
        name={name}
        isFirst={isFirst}
        isLast={isLast}
        actions={handlers.column}
      />
      <ColumnCards column={column} view={view} actions={handlers.card} />
      {column.system ? null : <KanbanAddTask listId={view.listId} column={rawColumn(column)} />}
    </section>
  )
}
