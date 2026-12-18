import { Anchor, Drawer, NavLink, Stack } from '@mantine/core'
import { IconCalendar, IconClock, IconListCheck, IconNote } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { NoteRoutePath, NotesNav } from '../../features/notes'
import { TaskListsNav } from '../../features/tasks'
import { RoutePath } from '../../shared/routing/paths'
import { SHEET_CONTENT_STYLES } from '../../shared/ui'
import styles from './shell.module.css'

interface SheetProps {
  readonly pathname: string
  readonly onClose: () => void
}

interface ModuleTabProps {
  readonly to: string
  readonly label: string
  readonly icon: ReactNode
  readonly active: boolean
  readonly onClose: () => void
}

function ModuleTab({ to, label, icon, active, onClose }: ModuleTabProps): ReactElement {
  return (
    <Anchor
      component={Link}
      to={to}
      underline="never"
      aria-current={active ? 'page' : undefined}
      className={styles.moduleTab}
      onClick={onClose}
    >
      {icon}
      {label}
    </Anchor>
  )
}

function ModuleTabs({ pathname, onClose }: SheetProps): ReactElement {
  const { t } = useTranslation()
  const notesActive = pathname.startsWith(NoteRoutePath.NOTES)
  return (
    <div className={styles.moduleTabs}>
      <ModuleTab
        to={RoutePath.TODAY}
        label={t('shell.modules.tasks')}
        icon={<IconListCheck className={styles.icon} aria-hidden />}
        active={!notesActive}
        onClose={onClose}
      />
      <ModuleTab
        to={NoteRoutePath.NOTES}
        label={t('shell.modules.notes')}
        icon={<IconNote className={styles.icon} aria-hidden />}
        active={notesActive}
        onClose={onClose}
      />
    </div>
  )
}

function TaskSheetNav({ pathname, onClose }: SheetProps): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <NavLink
        component={Link}
        to={RoutePath.TODAY}
        active={pathname === RoutePath.TODAY}
        label={t('shell.nav.today')}
        leftSection={<IconCalendar className={styles.icon} aria-hidden />}
        onClick={onClose}
      />
      <NavLink
        component={Link}
        to={RoutePath.UPCOMING}
        active={pathname === RoutePath.UPCOMING}
        label={t('shell.nav.upcoming')}
        leftSection={<IconClock className={styles.icon} aria-hidden />}
        onClick={onClose}
      />
      <TaskListsNav pathname={pathname} touch onNavigate={onClose} />
    </>
  )
}

/** What the sidebar holds on the desktop: the module switch and its own entries. */
export function MobileNavSheet({
  opened,
  pathname,
  onClose,
}: SheetProps & { readonly opened: boolean }): ReactElement {
  const { t } = useTranslation()
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="bottom"
      title={t('shell.nav.lists')}
      closeButtonProps={{ 'aria-label': t('common.close') }}
      padding="md"
      styles={SHEET_CONTENT_STYLES}
    >
      <Stack gap="0" className={styles.navSheet}>
        <ModuleTabs pathname={pathname} onClose={onClose} />
        {pathname.startsWith(NoteRoutePath.NOTES) ? (
          <NotesNav pathname={pathname} touch onNavigate={onClose} />
        ) : (
          <TaskSheetNav pathname={pathname} onClose={onClose} />
        )}
      </Stack>
    </Drawer>
  )
}
