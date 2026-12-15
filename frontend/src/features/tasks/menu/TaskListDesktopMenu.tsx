import { Menu } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { TooltipActionIcon } from '../../../shared/ui'
import type { TaskListMenuItem } from '../model'

interface TaskListDesktopMenuProps {
  readonly label: string
  readonly items: readonly TaskListMenuItem[]
}

export function TaskListDesktopMenu({ label, items }: TaskListDesktopMenuProps): ReactElement {
  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <TooltipActionIcon variant="subtle" color="gray" label={label}>
          <IconDots size="1rem" aria-hidden />
        </TooltipActionIcon>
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
