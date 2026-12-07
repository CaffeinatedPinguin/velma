import { Button, Group } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './kanban.module.css'

interface KanbanToolbarProps {
  readonly onAddColumn: () => void
  readonly hasColumns: boolean
}

/** The board-wide action lives in the header, while a column owns its cards. */
export function KanbanToolbar({ onAddColumn, hasColumns }: KanbanToolbarProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Group justify="flex-end" className={styles.toolbar}>
      <Button variant={hasColumns ? 'default' : 'light'} onClick={onAddColumn}>
        {t('tasks.kanban.addColumn')}
      </Button>
    </Group>
  )
}
