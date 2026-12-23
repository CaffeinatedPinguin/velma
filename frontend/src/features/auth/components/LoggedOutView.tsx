import { Alert, Button, Stack, Text, Title } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { IconInfoCircle, IconRefresh } from '@tabler/icons-react'
import { LoggedOutReason } from '../model'
import type { LoggedOutViewProps } from '../model'
import { AuthCard } from './AuthCard'
import { AUTH_CONTROL_STYLE } from './authControl'
import { FieldIcon } from './FieldIcon'
import styles from './auth.module.css'

const ICON_SIZE = '1rem'

function OtherDeviceAlert(): ReactElement {
  const { t } = useTranslation()
  const icon = (
    <FieldIcon label={t('auth.login.infoHint')}>
      <IconInfoCircle size={ICON_SIZE} />
    </FieldIcon>
  )

  return (
    <Alert role="status" className={styles.info} icon={icon}>
      {t('auth.loggedOut.otherDevice')}
    </Alert>
  )
}

export function LoggedOutView({ reason, onLogin }: LoggedOutViewProps): ReactElement {
  const { t } = useTranslation()
  const fromAnotherDevice = reason === LoggedOutReason.OTHER_DEVICE

  return (
    <AuthCard>
      <Stack gap="md">
        <div>
          <Title order={1} size="h2" mt="xs">
            {t('auth.loggedOut.heading')}
          </Title>
          {fromAnotherDevice ? null : (
            <Text c="dimmed" size="sm">
              {t('auth.loggedOut.thisDevice')}
            </Text>
          )}
        </div>
        {fromAnotherDevice ? <OtherDeviceAlert /> : null}
        <Button
          type="button"
          fullWidth
          onClick={onLogin}
          style={AUTH_CONTROL_STYLE}
          leftSection={
            <FieldIcon label={t('auth.loggedOut.submit')}>
              <IconRefresh size={ICON_SIZE} />
            </FieldIcon>
          }
        >
          {t('auth.loggedOut.submit')}
        </Button>
      </Stack>
    </AuthCard>
  )
}
