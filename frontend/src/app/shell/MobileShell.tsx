import { Anchor, Drawer, Group, NavLink, Stack, Text, UnstyledButton } from '@mantine/core'
import {
  IconCalendar,
  IconClock,
  IconDots,
  IconLogout,
  IconNote,
  IconPlus,
  IconSettings,
  IconTag,
} from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { NoteRoutePath, NotesNav } from '../../features/notes'
import { TaskListsNav } from '../../features/tasks'
import { RoutePath } from '../../shared/routing/paths'
import { SHEET_CONTENT_STYLES, TOUCH_TARGET_REM, TooltipActionIcon } from '../../shared/ui'
import styles from './shell.module.css'

const ADD_ICON_SIZE = '1.25rem'

interface MobileNavItemProps {
  readonly to: RoutePath
  readonly label: string
  readonly icon: ReactNode
  readonly active: boolean
}

function MobileNavItem({ to, label, icon, active }: MobileNavItemProps): ReactElement {
  return (
    <Anchor
      component={Link}
      to={to}
      underline="never"
      aria-current={active ? 'page' : undefined}
      className={styles.navItem}
    >
      {icon}
      <Text className={styles.navLabel} size="xs">
        {label}
      </Text>
    </Anchor>
  )
}

interface MoreButtonProps {
  readonly active: boolean
  readonly onOpen: () => void
}

function MoreButton({ active, onOpen }: MoreButtonProps): ReactElement {
  const { t } = useTranslation()
  return (
    <UnstyledButton
      className={styles.navButton}
      data-active={active ? true : undefined}
      onClick={onOpen}
    >
      <IconDots className={styles.icon} aria-hidden />
      <Text className={styles.navLabel} size="xs">
        {t('shell.nav.more')}
      </Text>
    </UnstyledButton>
  )
}

interface MoreSheetNavProps {
  readonly to: string
  readonly label: string
  readonly icon?: ReactNode
  readonly active: boolean
  readonly onClose: () => void
}

function MoreSheetNav({ to, label, icon, active, onClose }: MoreSheetNavProps): ReactElement {
  return (
    <NavLink
      component={Link}
      to={to}
      active={active}
      label={label}
      leftSection={icon}
      onClick={onClose}
      className={styles.sheetRow}
    />
  )
}

interface MoreSheetProps {
  readonly opened: boolean
  readonly pathname: string
  readonly onClose: () => void
  readonly onLogout: () => void
}

interface MoreSheetContentProps {
  readonly pathname: string
  readonly onClose: () => void
  readonly onLogout: () => void
}

function MoreSheetLogout({ onLogout }: { readonly onLogout: () => void }): ReactElement {
  const { t } = useTranslation()
  return (
    <NavLink
      component="button"
      type="button"
      label={t('shell.logout')}
      leftSection={<IconLogout className={styles.icon} aria-hidden />}
      className={styles.sheetRow}
      onClick={onLogout}
    />
  )
}

function ModuleSwitch({
  pathname,
  onClose,
}: {
  readonly pathname: string
  readonly onClose: () => void
}): ReactElement {
  const { t } = useTranslation()
  const notesActive = pathname.startsWith(NoteRoutePath.NOTES)
  return (
    <>
      <Text className={styles.sheetSection}>{t('shell.section.modules')}</Text>
      <MoreSheetNav
        to={RoutePath.TODAY}
        label={t('shell.modules.tasks')}
        icon={<IconCalendar className={styles.icon} aria-hidden />}
        active={!notesActive}
        onClose={onClose}
      />
      <MoreSheetNav
        to={NoteRoutePath.NOTES}
        label={t('shell.modules.notes')}
        icon={<IconNote className={styles.icon} aria-hidden />}
        active={notesActive}
        onClose={onClose}
      />
    </>
  )
}

function TaskSheetNav({
  pathname,
  onClose,
}: {
  readonly pathname: string
  readonly onClose: () => void
}): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <Text className={styles.sheetSection}>{t('shell.section.tasks')}</Text>
      <MoreSheetNav
        to={RoutePath.UPCOMING}
        label={t('shell.nav.upcoming')}
        icon={<IconClock className={styles.icon} aria-hidden />}
        active={pathname === RoutePath.UPCOMING}
        onClose={onClose}
      />
      <MoreSheetNav
        to={RoutePath.TODAY}
        label={t('shell.nav.today')}
        icon={<IconCalendar className={styles.icon} aria-hidden />}
        active={pathname === RoutePath.TODAY}
        onClose={onClose}
      />
      <TaskListsNav pathname={pathname} touch onNavigate={onClose} />
    </>
  )
}

function MoreSheetContent({ pathname, onClose, onLogout }: MoreSheetContentProps): ReactElement {
  const { t } = useTranslation()
  const notesActive = pathname.startsWith(NoteRoutePath.NOTES)
  return (
    <Stack gap="0" className={styles.sheet}>
      <ModuleSwitch pathname={pathname} onClose={onClose} />
      {notesActive ? (
        <>
          <Text className={styles.sheetSection}>{t('shell.section.notes')}</Text>
          <NotesNav pathname={pathname} touch onNavigate={onClose} />
        </>
      ) : (
        <TaskSheetNav pathname={pathname} onClose={onClose} />
      )}
      <Text className={styles.sheetSection}>{t('shell.section.global')}</Text>
      <MoreSheetNav
        to={RoutePath.TAGS}
        label={t('shell.nav.tags')}
        icon={<IconTag className={styles.icon} aria-hidden />}
        active={pathname === RoutePath.TAGS}
        onClose={onClose}
      />
      <MoreSheetNav
        to={RoutePath.SETTINGS}
        label={t('shell.nav.settings')}
        icon={<IconSettings className={styles.icon} aria-hidden />}
        active={pathname === RoutePath.SETTINGS}
        onClose={onClose}
      />
      <MoreSheetLogout onLogout={onLogout} />
    </Stack>
  )
}

export function MoreSheet({ opened, pathname, onClose, onLogout }: MoreSheetProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="bottom"
      title={t('shell.nav.more')}
      closeButtonProps={{ 'aria-label': t('common.close') }}
      padding="md"
      styles={SHEET_CONTENT_STYLES}
    >
      <MoreSheetContent pathname={pathname} onClose={onClose} onLogout={onLogout} />
    </Drawer>
  )
}

interface AddButtonProps {
  readonly onOpen: () => void
}

/** The round phone add button; its label is the tooltip and the accessible name. */
function AddButton({ onOpen }: AddButtonProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TooltipActionIcon
      label={t('shell.add')}
      className={styles.addButton}
      radius="xl"
      size={TOUCH_TARGET_REM}
      variant="filled"
      onClick={onOpen}
    >
      <IconPlus size={ADD_ICON_SIZE} aria-hidden />
    </TooltipActionIcon>
  )
}

interface MobileFooterProps {
  readonly pathname: string
  readonly onOpen: () => void
  readonly onAdd: () => void
}

export function MobileFooter({ pathname, onOpen, onAdd }: MobileFooterProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Group h="100%" gap="0">
      <MobileNavItem
        to={RoutePath.TODAY}
        label={t('shell.nav.today')}
        icon={<IconCalendar className={styles.icon} aria-hidden />}
        active={pathname === RoutePath.TODAY}
      />
      <AddButton onOpen={onAdd} />
      <MoreButton active={pathname !== RoutePath.TODAY} onOpen={onOpen} />
    </Group>
  )
}
