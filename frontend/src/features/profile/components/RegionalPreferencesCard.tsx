import { Alert, Button, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SectionCard, TOUCH_TARGET_REM } from '../../../shared/ui'
import { useRegionalPreferences } from '../usePreferences'
import type { RegionalPreferencesModel } from '../usePreferences'
import { TimeZoneSection } from './TimeZoneSection'

function RegionalContent({ model }: { readonly model: RegionalPreferencesModel }): ReactElement {
  const { t } = useTranslation()
  const timeZone = model.timeZone.data

  if (model.timeZone.isError) {
    return (
      <Alert color="red" title={t('profile.loadError')}>
        <Button variant="default" onClick={model.retry} style={{ minHeight: TOUCH_TARGET_REM }}>
          {t('common.tryAgain')}
        </Button>
      </Alert>
    )
  }
  if (timeZone === undefined) {
    return <Text c="dimmed">{t('profile.loading')}</Text>
  }

  const confirmedZone = timeZone.zone ?? timeZone.effectiveZone
  return (
    <Stack gap="sm">
      {model.saveFailed ? <Alert color="red">{t('profile.saveError')}</Alert> : null}
      <TimeZoneSection
        key={`${confirmedZone}:${String(model.zoneRestoreKey)}`}
        value={confirmedZone}
        effectiveZone={timeZone.effectiveZone}
        hasOwnZone={Boolean(timeZone.zone)}
        error={model.zoneError}
        onSave={model.selectZone}
        onReset={model.resetZone}
      />
    </Stack>
  )
}

export function RegionalPreferencesCard(): ReactElement {
  const { t } = useTranslation()
  const model = useRegionalPreferences()
  return (
    <SectionCard heading={t('profile.regionalHeading')}>
      <RegionalContent model={model} />
    </SectionCard>
  )
}
