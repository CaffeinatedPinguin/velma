import { ActionIcon, Menu, Tooltip, UnstyledButton } from '@mantine/core'
import { useDisclosure, useMediaQuery } from '@mantine/hooks'
import { IconDots } from '@tabler/icons-react'
import type { ActionIconProps, ElementProps } from '@mantine/core'
import type { ReactElement } from 'react'
import { forwardRef } from 'react'
import { AppDialog, MOBILE_QUERY, TOOLTIP_EVENTS, TOUCH_TARGET_REM } from '../../../shared/ui'
import styles from '../notes.module.css'

export interface NoteMenuItem {
  readonly key: string
  readonly label: string
  readonly disabled: boolean
  readonly danger: boolean
  readonly onSelect: () => void
}

interface NoteMenuProps {
  readonly label: string
  readonly items: readonly NoteMenuItem[]
}

type TriggerProps = ElementProps<'button', keyof ActionIconProps> & { readonly label: string }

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

function PhoneNoteMenu({ label, items }: NoteMenuProps): ReactElement {
  const [opened, { open, close }] = useDisclosure(false)

  return (
    <>
      <Trigger label={label} aria-haspopup="dialog" aria-expanded={opened} onClick={open} />
      {opened ? (
        <AppDialog title={label} onClose={close} compact>
          <div>
            {items.map((item) => (
              <UnstyledButton
                key={item.key}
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

/** The note row and detail menu: desktop dropdown and phone bottom sheet. */
export function NoteMenu({ label, items }: NoteMenuProps): ReactElement {
  const isPhone = useMediaQuery(MOBILE_QUERY)

  if (isPhone) {
    return <PhoneNoteMenu label={label} items={items} />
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
