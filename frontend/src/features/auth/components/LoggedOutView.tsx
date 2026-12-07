import { Alert, Button, Stack, Text, Title } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { LoggedOutReason } from '../model'
import type { LoggedOutViewProps } from '../model'
import { AuthCard } from './AuthCard'

export function LoggedOutView({ reason, onLogin }: LoggedOutViewProps): ReactElement {
  const { t } = useTranslation()
  const fromAnotherDevice = reason === LoggedOutReason.OTHER_DEVICE

  return (
    <AuthCard>
      <Stack gap="md">
        <Stack gap={4}>
          <Text fw={600} size="xl">
            {t('common.appName')}
          </Text>
          <Text c="dimmed" size="sm">
            {t('common.tagline')}
          </Text>
        </Stack>
        <div>
          <Title order={1}>{t('auth.loggedOut.heading')}</Title>
          {fromAnotherDevice ? null : (
            <Text c="dimmed" size="sm">
              {t('auth.loggedOut.thisDevice')}
            </Text>
          )}
        </div>
        {fromAnotherDevice ? (
          <Alert color="blue" role="status">
            {t('auth.loggedOut.otherDevice')}
          </Alert>
        ) : null}
        <Button type="button" fullWidth onClick={onLogin} style={{ minHeight: TOUCH_TARGET_REM }}>
          {t('auth.loggedOut.submit')}
        </Button>
      </Stack>
    </AuthCard>
  )
}
