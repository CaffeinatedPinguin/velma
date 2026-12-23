import { Menu, Tooltip, UnstyledButton } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { KanbanColumnResponse } from '../../../shared/api/generated/types'
import styles from './kanban.module.css'

export interface KanbanColumnActions {
  readonly pending: boolean
  readonly onRename: (column: KanbanColumnResponse) => void
  readonly onMoveLeft: (column: KanbanColumnResponse) => void
  readonly onMoveRight: (column: KanbanColumnResponse) => void
  readonly onDelete: (column: KanbanColumnResponse) => void
}

interface KanbanColumnMenuProps {
  readonly column: KanbanColumnResponse
  readonly isFirst: boolean
  readonly isLast: boolean
  readonly actions: KanbanColumnActions
}

interface MenuItemsProps {
  readonly column: KanbanColumnResponse
  readonly isFirst: boolean
  readonly isLast: boolean
  readonly actions: KanbanColumnActions
}

/** Rename, reorder and delete; the edge moves are disabled at the edges. */
function MenuItems({ column, isFirst, isLast, actions }: MenuItemsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <Menu.Item
        onClick={() => {
          actions.onRename(column)
        }}
      >
        {t('tasks.rename')}
      </Menu.Item>
      <Menu.Item
        disabled={isFirst || actions.pending}
        onClick={() => {
          actions.onMoveLeft(column)
        }}
      >
        {t('tasks.kanban.moveColumnLeft')}
      </Menu.Item>
      <Menu.Item
        disabled={isLast || actions.pending}
        onClick={() => {
          actions.onMoveRight(column)
        }}
      >
        {t('tasks.kanban.moveColumnRight')}
      </Menu.Item>
      <Menu.Divider />
      <Menu.Item
        color="red"
        onClick={() => {
          actions.onDelete(column)
        }}
      >
        {t('tasks.kanban.deleteColumn')}
      </Menu.Item>
    </>
  )
}

/** Rename, reorder and delete live in the column menu; "Bez kolumny" has none. */
export function KanbanColumnMenu({
  column,
  isFirst,
  isLast,
  actions,
}: KanbanColumnMenuProps): ReactElement {
  const { t } = useTranslation()
  const label = t('tasks.kanban.columnMenu', { name: column.name })

  return (
    <Menu position="bottom-end" withinPortal>
      <Tooltip label={label} events={{ hover: true, focus: true, touch: false }}>
        <Menu.Target>
          <UnstyledButton className={styles.columnMenuButton} aria-label={label}>
            <IconDots size="1rem" aria-hidden />
          </UnstyledButton>
        </Menu.Target>
      </Tooltip>
      <Menu.Dropdown>
        <MenuItems column={column} isFirst={isFirst} isLast={isLast} actions={actions} />
      </Menu.Dropdown>
    </Menu>
  )
}
