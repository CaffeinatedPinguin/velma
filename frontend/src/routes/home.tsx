import { Stack, Title } from '@mantine/core'
import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useMe } from '../features/auth'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'

function HomePage(): ReactElement {
  const { t } = useTranslation()
  const me = useMe()

  return (
    <Stack gap="sm">
      <Title order={1}>{t('auth.home.heading', { name: me.data?.displayName ?? '' })}</Title>
    </Stack>
  )
}

export const homeRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.HOME,
  component: HomePage,
})
