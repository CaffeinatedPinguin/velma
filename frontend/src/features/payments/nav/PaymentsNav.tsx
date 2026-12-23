import { NavLink, Stack } from '@mantine/core'
import { IconCreditCard, IconList, IconRepeat, IconWallet } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { PaymentsRoutePath } from '../model'

interface PaymentsNavProps {
  readonly pathname: string
  readonly onNavigate?: (() => void) | undefined
  readonly touch?: boolean
}

function startsWithSegment(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`)
}

const ICON_SIZE = '1.125rem'

const ENTRIES = [
  {
    to: PaymentsRoutePath.MONTH,
    label: 'payments.nav.month',
    icon: IconCreditCard,
    // The month owns settling and the occurrence details: they open from it.
    isActive: (pathname: string): boolean =>
      pathname === PaymentsRoutePath.MONTH ||
      startsWithSegment(pathname, PaymentsRoutePath.SETTLE) ||
      startsWithSegment(pathname, '/payments/occurrences'),
  },
  {
    to: PaymentsRoutePath.SERVICES,
    label: 'payments.nav.services',
    icon: IconRepeat,
    isActive: (pathname: string): boolean =>
      startsWithSegment(pathname, PaymentsRoutePath.SERVICES),
  },
  {
    to: PaymentsRoutePath.METHODS,
    label: 'payments.nav.methods',
    icon: IconWallet,
    isActive: (pathname: string): boolean => startsWithSegment(pathname, PaymentsRoutePath.METHODS),
  },
  {
    to: PaymentsRoutePath.STATISTICS,
    label: 'payments.nav.statistics',
    icon: IconList,
    isActive: (pathname: string): boolean =>
      startsWithSegment(pathname, PaymentsRoutePath.STATISTICS),
  },
] as const

/** The sidebar of the payments module and the content of its phone "Lists" sheet. */
export function PaymentsNav({
  pathname,
  touch = false,
  onNavigate,
}: PaymentsNavProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="0" component="nav" aria-label={t('payments.nav.module')}>
      {ENTRIES.map((entry) => (
        <NavLink
          key={entry.to}
          component={Link}
          to={entry.to}
          active={entry.isActive(pathname)}
          label={t(entry.label)}
          leftSection={<entry.icon size={ICON_SIZE} aria-hidden />}
          style={touch ? { minHeight: TOUCH_TARGET_REM } : undefined}
          {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
        />
      ))}
    </Stack>
  )
}
