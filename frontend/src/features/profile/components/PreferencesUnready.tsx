import { Alert, Button, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SectionBlock, TOUCH_TARGET_REM } from '../../../shared/ui'

interface PreferencesUnreadyProps {
  readonly failed: boolean
  readonly onRetry: () => void
}

/** The loading line or the load failure of a preferences card. */
export function PreferencesUnready({ failed, onRetry }: PreferencesUnreadyProps): ReactElement {
  const { t } = useTranslation()

  return (
    <SectionBlock>
      {failed ? (
        <Alert color="red" title={t('profile.loadError')}>
          <Button variant="default" onClick={onRetry} style={{ minHeight: TOUCH_TARGET_REM }}>
            {t('common.tryAgain')}
          </Button>
        </Alert>
      ) : (
        <Text c="dimmed">{t('profile.loading')}</Text>
      )}
    </SectionBlock>
  )
}
