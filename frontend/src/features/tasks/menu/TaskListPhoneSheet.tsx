import { ActionIcon, Drawer, UnstyledButton } from '@mantine/core'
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

export function TaskListPhoneSheet({ list, label, items }: TaskListPhoneSheetProps): ReactElement {
  const { t } = useTranslation()
  const menu = useTaskListMenu()
  return (
    <>
      <ActionIcon
        variant="subtle"
        color="gray"
        aria-label={label}
        onClick={menu.open}
        style={{ minWidth: TOUCH_TARGET_REM, minHeight: TOUCH_TARGET_REM }}
      >
        <IconDots aria-hidden />
      </ActionIcon>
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
