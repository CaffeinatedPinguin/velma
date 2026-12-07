import { ActionIcon, Drawer, Tooltip, UnstyledButton } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListResponse } from '../../../shared/api/generated/types'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import type { TaskListMenuItem } from '../model'
import styles from '../tasks.module.css'
import { useTaskListMenu } from './useTaskListMenu'

interface TaskListPhoneSheetProps {
  readonly list: TaskListResponse
  readonly label: string
  readonly items: readonly TaskListMenuItem[]
}

interface PhoneMenuButtonProps {
  readonly label: string
  readonly onOpen: () => void
}

function PhoneMenuButton({ label, onOpen }: PhoneMenuButtonProps): ReactElement {
  return (
    <Tooltip label={label} events={{ hover: true, focus: true, touch: false }}>
      <ActionIcon
        variant="subtle"
        color="gray"
        aria-label={label}
        onClick={onOpen}
        style={{ minWidth: TOUCH_TARGET_REM, minHeight: TOUCH_TARGET_REM }}
      >
        <IconDots aria-hidden />
      </ActionIcon>
    </Tooltip>
  )
}

export function TaskListPhoneSheet({ list, label, items }: TaskListPhoneSheetProps): ReactElement {
  const { t } = useTranslation()
  const menu = useTaskListMenu()
  return (
    <>
      <PhoneMenuButton label={label} onOpen={menu.open} />
      <Drawer
        opened={menu.opened}
        onClose={menu.close}
        position="bottom"
        title={list.name}
        closeButtonProps={{ 'aria-label': t('common.close') }}
        padding="md"
      >
        {items.map((item) => (
          <UnstyledButton
            key={item.key}
            className={styles.sheetItem}
            data-danger={item.danger ? true : undefined}
            disabled={item.disabled}
            onClick={() => {
              menu.close()
              item.onSelect()
            }}
          >
            {item.label}
          </UnstyledButton>
        ))}
      </Drawer>
    </>
  )
}
