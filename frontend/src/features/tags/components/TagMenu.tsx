import { ActionIcon, Menu, Tooltip } from '@mantine/core'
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

interface TagMenuButtonProps {
  readonly label: string
  readonly isPhone: boolean
}

function TagMenuButton({ label, isPhone }: TagMenuButtonProps): ReactElement {
  return (
    <Tooltip label={label} events={{ hover: true, focus: true, touch: false }}>
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          color="gray"
          aria-label={label}
          style={isPhone ? { minWidth: TOUCH_TARGET_REM, minHeight: TOUCH_TARGET_REM } : undefined}
        >
          <IconDots aria-hidden />
        </ActionIcon>
      </Menu.Target>
    </Tooltip>
  )
}

export function TagMenu({ tag, isPhone, actions }: TagMenuProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Menu position="bottom-end" withinPortal>
      {/* The dots button has no visible text, so its tooltip repeats the
          accessible name; Menu.Target forwards the tooltip props to the
          button. */}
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
