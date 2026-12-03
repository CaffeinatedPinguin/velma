import { useMediaQuery } from '@mantine/hooks'
import { useRouterState } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { RoutePath } from '../../shared/routing/paths'
import { MOBILE_QUERY } from './constants'
import { DesktopShell } from './DesktopShell'
import { MobileShell } from './MobileShell'

// The guarded layout route picks one presentation; both share the route tree,
// the session guard and the i18n bundles (ADR 0008, "Mobile i edytory").
export function AppShellLayout(): ReactElement {
  // This is a SPA without SSR: read the media query in the first render instead
  // of rendering the desktop variant until an effect flips the layout.
  const isMobile = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const { t } = useTranslation()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const title = pathname === RoutePath.SETTINGS ? t('shell.settingsHeading') : t('shell.nav.today')

  return isMobile ? <MobileShell title={title} /> : <DesktopShell title={title} />
}
