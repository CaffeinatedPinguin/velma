import { HeaderSlot } from '../shared/ui'
import { Stack, Title } from '@mantine/core'
import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useMe } from '../features/auth'
import { PasswordChangeSettings } from '../features/auth'
import { NotificationsSettings, useNotificationSettings } from '../features/notifications'
import { PaymentReminderSettings } from '../features/payments'
import { ProfileSettings } from '../features/profile'
import { SessionsScreen } from '../features/sessions'
import { VaultSettings } from '../features/vault'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'
import styles from './settings.module.css'

function SettingsPage(): ReactElement {
  const { t } = useTranslation()
  // The layout guard cached `me`; its zone formats the session timestamps.
  const me = useMe()
  // The reminder card warns when no Pushover is set up; the data is the one the
  // Notifications section already loads.
  const notifications = useNotificationSettings()
  const pushoverConfigured = notifications.data?.configured ?? null

  return (
    <Stack gap="lg">
      <div className={`app-page-header ${styles.header ?? ''}`}>
        <Title order={1} size="h2">
          {t('shell.settingsHeading')}
        </Title>
        <HeaderSlot />
      </div>
      <ProfileSettings person={me} />
      {me.data?.loginMethod === 'LOCAL' ? <PasswordChangeSettings /> : null}
      {me.data === undefined ? null : <VaultSettings personId={me.data.id} />}
      <NotificationsSettings />
      <PaymentReminderSettings pushoverConfigured={pushoverConfigured} />
      <SessionsScreen timeZone={me.data?.timeZone} />
    </Stack>
  )
}

export const settingsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.SETTINGS,
  component: SettingsPage,
})
