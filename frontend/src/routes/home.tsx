import { Button, Stack, Title } from '@mantine/core'
import { Link, createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useLogout, useMe } from '../features/auth'
import { TOUCH_TARGET_REM } from '../shared/ui'
import { RoutePath } from '../shared/routing/paths'
import { rootRoute } from './__root'
import { requireSession } from './guards'

function HomePage(): ReactElement {
  const { t } = useTranslation()
  const me = useMe()
  const logout = useLogout()

  return (
    <main>
      <Title order={1}>{t('auth.home.heading', { name: me.data?.displayName ?? '' })}</Title>
      <Stack gap="sm">
        <Link to={RoutePath.SESSIONS}>{t('auth.home.sessions')}</Link>
        <Button
          onClick={() => {
            logout.mutate()
          }}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('auth.home.logout')}
        </Button>
      </Stack>
    </main>
  )
}

export const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: RoutePath.HOME,
  beforeLoad: requireSession,
  component: HomePage,
})
