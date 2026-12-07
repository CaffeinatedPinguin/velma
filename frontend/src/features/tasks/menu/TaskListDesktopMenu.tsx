import { ActionIcon, Menu, Tooltip } from '@mantine/core'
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
      {/* The dots button has no visible text, so its tooltip repeats the
          accessible name; Menu.Target forwards the tooltip props to the
          button. */}
      <Tooltip label={label} events={{ hover: true, focus: true, touch: false }}>
        <Menu.Target>
          <ActionIcon variant="subtle" color="gray" aria-label={label}>
            <IconDots aria-hidden />
          </ActionIcon>
        </Menu.Target>
      </Tooltip>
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
