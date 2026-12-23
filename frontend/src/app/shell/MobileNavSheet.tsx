import { Drawer, NavLink, Stack } from '@mantine/core'
import { IconCalendar, IconClock } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { NotesNav } from '../../features/notes'
import { isPaymentsPath, PaymentsNav } from '../../features/payments'
import { TaskListsNav } from '../../features/tasks'
import { RoutePath } from '../../shared/routing/paths'
import { SHEET_CONTENT_STYLES } from '../../shared/ui'
import { isNotesPath } from './modules'
import styles from './shell.module.css'

interface SheetProps {
  readonly pathname: string
  readonly onClose: () => void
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

function ModuleSheetNav({ pathname, onClose }: SheetProps): ReactElement {
  if (isNotesPath(pathname)) {
    return <NotesNav pathname={pathname} touch onNavigate={onClose} />
  }

  if (isPaymentsPath(pathname)) {
    return <PaymentsNav pathname={pathname} touch onNavigate={onClose} />
  }

  return <TaskSheetNav pathname={pathname} onClose={onClose} />
}

/** The context of the current module: what the desktop sidebar holds for it. */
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
        <ModuleSheetNav pathname={pathname} onClose={onClose} />
      </Stack>
    </Drawer>
  )
}
