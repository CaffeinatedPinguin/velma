import { ActionIcon, Menu, Tooltip } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { MOBILE_QUERY, TOOLTIP_EVENTS, TOUCH_TARGET_REM } from '../../../shared/ui'
import type { TaskListMenuItem } from '../model'
import styles from '../screens.module.css'

interface TaskRowMenuProps {
  readonly label: string
  readonly items: readonly TaskListMenuItem[]
}

/**
 * The row menu of the task rows: reorder, archive or restore and delete. The
 * icon button keeps its accessible name and adds the same hint as a tooltip for
 * the mouse and the keyboard (owner rule: every icon explains itself). On the
 * phone every item is a full touch target.
 */
export function TaskRowMenu({ label, items }: TaskRowMenuProps): ReactElement {
  const isPhone = useMediaQuery(MOBILE_QUERY)
  const itemStyle = isPhone ? { minHeight: TOUCH_TARGET_REM } : undefined
  return (
    <Menu withinPortal position="bottom-end">
      <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow hideDetached={false}>
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="gray"
            aria-label={label}
            className={styles.rowMenu}
            style={{ minWidth: TOUCH_TARGET_REM, minHeight: TOUCH_TARGET_REM }}
          >
            <IconDots size="1rem" aria-hidden />
          </ActionIcon>
        </Menu.Target>
      </Tooltip>
      <Menu.Dropdown>
        {items.map((item) => (
          <Menu.Item
            key={item.key}
            disabled={item.disabled}
            style={itemStyle}
            {...(item.danger ? { color: 'red' as const } : {})}
            onClick={item.onSelect}
          >
            {item.label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}
