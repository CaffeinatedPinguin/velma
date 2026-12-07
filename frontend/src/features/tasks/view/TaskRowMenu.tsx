import { ActionIcon, Menu, Tooltip } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import styles from '../screens.module.css'

interface TaskRowMenuProps {
  readonly title: string
  readonly onDelete: () => void
}

/**
 * The row menu of the mockup: one action, "Usuń", which asks for confirmation.
 * The icon button keeps its accessible name and adds the same hint as a tooltip
 * for the mouse and the keyboard (owner rule: every icon explains itself).
 */
export function TaskRowMenu({ title, onDelete }: TaskRowMenuProps): ReactElement {
  const { t } = useTranslation()
  const label = t('tasks.row.menu', { title })
  return (
    <Menu withinPortal position="bottom-end">
      <Tooltip
        label={label}
        position="bottom-end"
        events={{ hover: true, focus: true, touch: false }}
        hideDetached={false}
      >
        <Menu.Target>
          <ActionIcon variant="subtle" color="gray" aria-label={label} className={styles.rowMenu}>
            <IconDots size="1rem" aria-hidden />
          </ActionIcon>
        </Menu.Target>
      </Tooltip>
      <Menu.Dropdown>
        <Menu.Item color="red" onClick={onDelete}>
          {t('tasks.row.delete')}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}
