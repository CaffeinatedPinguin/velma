import { ActionIcon, Menu } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TagResponse } from '../../../shared/api/generated/types'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import type { TagRowActions } from '../model'

interface TagMenuProps {
  readonly tag: TagResponse
  readonly isPhone: boolean
  readonly actions: TagRowActions
}

export function TagMenu({ tag, isPhone, actions }: TagMenuProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          color="gray"
          aria-label={t('tags.menuLabel', { name: tag.name })}
          style={isPhone ? { minWidth: TOUCH_TARGET_REM, minHeight: TOUCH_TARGET_REM } : undefined}
        >
          <IconDots aria-hidden />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item
          onClick={() => {
            actions.onRename(tag)
          }}
        >
          {t('tags.rename')}
        </Menu.Item>
        <Menu.Item
          color="red"
          onClick={() => {
            actions.onDelete(tag)
          }}
        >
          {t('tags.delete')}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  )
}
