import { ActionIcon, Menu, Tooltip } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import type { BoardColumn } from './model'
import { columnIdOf } from './model'
import styles from './kanban.module.css'

interface KanbanCardMenuProps {
  readonly task: TaskResponse
  readonly columns: readonly BoardColumn[]
  readonly pending: boolean
  readonly onMove: (taskId: string, columnId: string | null) => void
  readonly onDelete: (task: TaskResponse) => void
}

interface MoveItemsProps {
  readonly taskId: string
  readonly targets: readonly BoardColumn[]
  readonly pending: boolean
  readonly onMove: (taskId: string, columnId: string | null) => void
}

/** The move targets other than the current column, then the divider. */
function MoveItems({ taskId, targets, pending, onMove }: MoveItemsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <Menu.Label>{t('tasks.kanban.moveTo')}</Menu.Label>
      {targets.map((column) => (
        <Menu.Item
          key={column.id}
          disabled={pending}
          onClick={() => {
            onMove(taskId, column.system ? null : column.id)
          }}
        >
          {t('tasks.kanban.moveToColumn', {
            name: column.system ? t('tasks.kanban.noColumn') : column.name,
          })}
        </Menu.Item>
      ))}
      <Menu.Divider />
    </>
  )
}

/** The accessible alternative to dragging: move to a column or delete the card. */
export function KanbanCardMenu({
  task,
  columns,
  pending,
  onMove,
  onDelete,
}: KanbanCardMenuProps): ReactElement {
  const { t } = useTranslation()
  const label = t('tasks.kanban.cardMenu', { title: task.title })
  const current = columnIdOf(task)
  const targets = columns.filter((column) => (column.system ? null : column.id) !== current)

  return (
    <Menu position="bottom-end" withinPortal>
      <Tooltip label={label} events={{ hover: true, focus: true, touch: false }}>
        <Menu.Target>
          <ActionIcon variant="subtle" color="gray" aria-label={label} className={styles.cardMenu}>
            <IconDots size="1rem" aria-hidden />
          </ActionIcon>
        </Menu.Target>
      </Tooltip>
      <Menu.Dropdown>
        <MoveItems taskId={task.id} targets={targets} pending={pending} onMove={onMove} />
        <Menu.Item
          color="red"
          onClick={() => {
            onDelete(task)
          }}
        >
          {t('tasks.kanban.deleteTask')}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}
