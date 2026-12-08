import { ActionIcon, Menu, Tooltip, UnstyledButton } from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { IconDots } from '@tabler/icons-react'
import type { ActionIconProps, ElementProps } from '@mantine/core'
import type { ReactElement } from 'react'
import { forwardRef } from 'react'
import { AppDialog, MOBILE_QUERY, TOOLTIP_EVENTS, TOUCH_TARGET_REM } from '../../../shared/ui'
import type { TaskListMenuItem } from '../model'
import styles from '../screens.module.css'

interface TaskRowMenuProps {
  readonly label: string
  readonly items: readonly TaskListMenuItem[]
}

type TriggerProps = ElementProps<'button', keyof ActionIconProps> & { readonly label: string }

// The icon button keeps its accessible name; its tooltip repeats it (owner rule:
// every icon explains itself).
const Trigger = forwardRef<HTMLButtonElement, TriggerProps>(function Trigger(
  { label, ...rest },
  ref,
): ReactElement {
  return (
    <ActionIcon
      {...rest}
      ref={ref}
      variant="subtle"
      color="gray"
      aria-label={label}
      className={styles.rowMenu}
      style={{ minWidth: TOUCH_TARGET_REM, minHeight: TOUCH_TARGET_REM }}
    >
      <IconDots size="1rem" aria-hidden />
    </ActionIcon>
  )
})

/** On the phone the actions open as a bottom sheet with large rows (mockup). */
function PhoneRowMenu({ label, items }: TaskRowMenuProps): ReactElement {
  const [opened, { open, close }] = useDisclosure(false)
  return (
    <>
      <Trigger label={label} aria-haspopup="menu" aria-expanded={opened} onClick={open} />
      {opened ? (
        <AppDialog title={label} onClose={close}>
          <div role="menu" aria-label={label}>
            {items.map((item) => (
              <UnstyledButton
                key={item.key}
                role="menuitem"
                className={styles.sheetAction}
                data-danger={item.danger || undefined}
                disabled={item.disabled}
                style={{ minHeight: TOUCH_TARGET_REM }}
                onClick={() => {
                  close()
                  item.onSelect()
                }}
              >
                {item.label}
              </UnstyledButton>
            ))}
          </div>
        </AppDialog>
      ) : null}
    </>
  )
}

/** The row menu of the task rows: reorder, archive or restore and delete. */
export function TaskRowMenu({ label, items }: TaskRowMenuProps): ReactElement {
  const isPhone = useMediaQuery(MOBILE_QUERY)
  if (isPhone) {
    return <PhoneRowMenu label={label} items={items} />
  }
  return (
    <Menu withinPortal position="bottom-end">
      <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow hideDetached={false}>
        <Menu.Target>
          <Trigger label={label} />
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
