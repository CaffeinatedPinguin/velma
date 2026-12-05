import { ActionIcon, Menu } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import type { TaskListMenuItem } from '../model'

interface TaskListDesktopMenuProps {
  readonly label: string
  readonly items: readonly TaskListMenuItem[]
}

export function TaskListDesktopMenu({ label, items }: TaskListDesktopMenuProps): ReactElement {
  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <ActionIcon variant="subtle" color="gray" aria-label={label}>
          <IconDots aria-hidden />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        {items.map((item) => (
          <Menu.Item
            key={item.key}
            disabled={item.disabled}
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
