import { Button, Group } from '@mantine/core'
import { IconEye } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './kanban.module.css'

interface KanbanToolbarProps {
  readonly onAddColumn: () => void
  readonly hasColumns: boolean
  /** Null while "Bez kolumny" is on the board. */
  readonly hiddenNoColumn: { readonly count: number; readonly onShow: () => void } | null
}

/** The board-wide actions sit after the last column; a column owns its cards. */
export function KanbanToolbar({
  onAddColumn,
  hasColumns,
  hiddenNoColumn,
}: KanbanToolbarProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Group className={styles.toolbar}>
      <Button variant={hasColumns ? 'default' : 'light'} onClick={onAddColumn}>
        {t('tasks.kanban.addColumn')}
      </Button>
      {hiddenNoColumn === null ? null : (
        <Button
          variant="subtle"
          leftSection={<IconEye size="1rem" aria-hidden />}
          onClick={hiddenNoColumn.onShow}
        >
          {t('tasks.kanban.showNoColumn', { number: hiddenNoColumn.count })}
        </Button>
      )}
    </Group>
  )
}
