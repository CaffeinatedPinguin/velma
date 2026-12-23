import { Menu } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TagResponse } from '../../../shared/api/generated/types'
import { TooltipActionIcon, TOUCH_TARGET_REM } from '../../../shared/ui'
import type { TagRowActions } from '../model'

interface TagMenuProps {
  readonly tag: TagResponse
  readonly isPhone: boolean
  readonly actions: TagRowActions
}

interface TagMenuButtonProps {
  readonly label: string
  readonly isPhone: boolean
}

function TagMenuButton({ label, isPhone }: TagMenuButtonProps): ReactElement {
  return (
    <Menu.Target>
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        label={label}
        style={isPhone ? { minWidth: TOUCH_TARGET_REM, minHeight: TOUCH_TARGET_REM } : undefined}
      >
        <IconDots size="1rem" aria-hidden />
      </TooltipActionIcon>
    </Menu.Target>
  )
}

export function TagMenu({ tag, isPhone, actions }: TagMenuProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Menu position="bottom-end" withinPortal>
      <TagMenuButton label={t('tags.menuLabel', { name: tag.name })} isPhone={isPhone} />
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
