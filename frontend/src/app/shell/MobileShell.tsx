import { Anchor, Drawer, Group, NavLink, Stack, Text, UnstyledButton } from '@mantine/core'
import {
  IconCalendar,
  IconFolders,
  IconDots,
  IconLogout,
  IconPlus,
  IconSettings,
  IconTag,
} from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { RoutePath } from '../../shared/routing/paths'
import { SHEET_CONTENT_STYLES, TOUCH_TARGET_REM, TooltipActionIcon } from '../../shared/ui'
import { MODULES } from './modules'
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

function ListsButton({ active, onOpen }: MoreButtonProps): ReactElement {
  const { t } = useTranslation()

  return (
    <UnstyledButton
      className={styles.navButton}
      data-active={active ? true : undefined}
      onClick={onOpen}
    >
      <IconFolders className={styles.icon} aria-hidden />
      <Text className={styles.navLabel} size="xs">
        {t('shell.nav.lists')}
      </Text>
    </UnstyledButton>
  )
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

/** The only place that lists every module on the phone, so it can grow. */
function MoreSheetModules({ pathname, onClose }: Omit<MoreSheetProps, 'opened' | 'onLogout'>) {
  const { t } = useTranslation()

  return (
    <>
      <Text className={styles.sheetSection}>{t('shell.section.modules')}</Text>
      {MODULES.map((module) => (
        <MoreSheetNav
          key={module.to}
          to={module.to}
          label={t(module.label)}
          icon={<module.icon className={styles.icon} aria-hidden />}
          active={module.isActive(pathname)}
          onClose={onClose}
        />
      ))}
    </>
  )
}

function MoreSheetContent({
  pathname,
  onClose,
  onLogout,
}: Omit<MoreSheetProps, 'opened'>): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="0" className={styles.sheet}>
      <MoreSheetModules pathname={pathname} onClose={onClose} />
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
  readonly onLists: () => void
  readonly onOpen: () => void
  readonly onAdd: () => void
}

/** Two halves around the add button, so it stays in the middle of the bar. */
export function MobileFooter({
  pathname,
  onLists,
  onOpen,
  onAdd,
}: MobileFooterProps): ReactElement {
  const { t } = useTranslation()
  const global = pathname === RoutePath.TAGS || pathname === RoutePath.SETTINGS

  return (
    <Group h="100%" gap="0" wrap="nowrap">
      <div className={styles.navHalf}>
        <MobileNavItem
          to={RoutePath.TODAY}
          label={t('shell.nav.today')}
          icon={<IconCalendar className={styles.icon} aria-hidden />}
          active={pathname === RoutePath.TODAY}
        />
        <ListsButton active={!global && pathname !== RoutePath.TODAY} onOpen={onLists} />
      </div>
      <AddButton onOpen={onAdd} />
      <div className={styles.navHalf}>
        <MoreButton active={global} onOpen={onOpen} />
      </div>
    </Group>
  )
}
