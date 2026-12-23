import { Drawer, Menu, UnstyledButton } from '@mantine/core'
import { IconDots } from '@tabler/icons-react'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteListResponse } from '../../../shared/api/generated/types'
import { TOUCH_TARGET_REM, TooltipActionIcon } from '../../../shared/ui'
import type { NoteListMenuItem, NoteListRowActions } from './model'
import styles from './lists.module.css'

export interface NoteListMenuProps {
  readonly list: NoteListResponse
  readonly isFirst: boolean
  readonly isLast: boolean
  readonly isPhone: boolean
  readonly movePending: boolean
  readonly actions: NoteListRowActions
}

interface MenuItemOptions {
  readonly list: NoteListResponse
  readonly isFirst: boolean
  readonly isLast: boolean
  readonly movePending: boolean
  readonly actions: NoteListRowActions
}

type MenuEntry = readonly [
  key: string,
  label: string,
  disabled: boolean,
  danger: boolean,
  run: (list: NoteListResponse) => void,
]

function useMenuItems({
  list,
  isFirst,
  isLast,
  movePending,
  actions,
}: MenuItemOptions): NoteListMenuItem[] {
  const { t } = useTranslation()
  const entries: readonly MenuEntry[] = [
    ['rename', t('notes.lists.rename'), false, false, actions.onRename],
    ['up', t('notes.lists.moveUp'), movePending || isFirst, false, actions.onMoveUp],
    ['down', t('notes.lists.moveDown'), movePending || isLast, false, actions.onMoveDown],
    ['delete', t('notes.lists.deleteList'), false, true, actions.onDelete],
  ]

  return entries.map(([key, label, disabled, danger, run]) => ({
    key,
    label,
    disabled,
    danger,
    onSelect: () => {
      run(list)
    },
  }))
}

function DesktopMenu({
  label,
  items,
}: {
  readonly label: string
  readonly items: readonly NoteListMenuItem[]
}): ReactElement {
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

function PhoneMenuButton({
  label,
  onOpen,
}: {
  readonly label: string
  readonly onOpen: () => void
}): ReactElement {
  return (
    <TooltipActionIcon
      variant="subtle"
      color="gray"
      label={label}
      onClick={onOpen}
      style={{ minWidth: TOUCH_TARGET_REM, minHeight: TOUCH_TARGET_REM }}
    >
      <IconDots aria-hidden />
    </TooltipActionIcon>
  )
}

function PhoneSheetItems({
  items,
  onSelect,
}: {
  readonly items: readonly NoteListMenuItem[]
  readonly onSelect: (item: NoteListMenuItem) => void
}): ReactElement {
  return (
    <>
      {items.map((item) => (
        <UnstyledButton
          key={item.key}
          className={styles.sheetItem}
          data-danger={item.danger ? true : undefined}
          disabled={item.disabled}
          onClick={() => {
            onSelect(item)
          }}
        >
          {item.label}
        </UnstyledButton>
      ))}
    </>
  )
}

function PhoneSheet({
  list,
  label,
  items,
}: {
  readonly list: NoteListResponse
  readonly label: string
  readonly items: readonly NoteListMenuItem[]
}): ReactElement {
  const { t } = useTranslation()
  const [opened, setOpened] = useState(false)

  return (
    <>
      <PhoneMenuButton
        label={label}
        onOpen={() => {
          setOpened(true)
        }}
      />
      <Drawer
        opened={opened}
        onClose={() => {
          setOpened(false)
        }}
        position="bottom"
        title={list.name}
        closeButtonProps={{ 'aria-label': t('common.close') }}
        padding="md"
      >
        <PhoneSheetItems
          items={items}
          onSelect={(item) => {
            setOpened(false)
            item.onSelect()
          }}
        />
      </Drawer>
    </>
  )
}

/** The desktop dropdown and the phone bottom sheet share one item list. */
export function NoteListMenu({
  list,
  isFirst,
  isLast,
  isPhone,
  movePending,
  actions,
}: NoteListMenuProps): ReactElement {
  const { t } = useTranslation()
  const items = useMenuItems({ list, isFirst, isLast, movePending, actions })
  const label = t('notes.lists.menuLabel', { name: list.name })

  if (isPhone) {
    return <PhoneSheet list={list} label={label} items={items} />
  }

  return <DesktopMenu label={label} items={items} />
}
