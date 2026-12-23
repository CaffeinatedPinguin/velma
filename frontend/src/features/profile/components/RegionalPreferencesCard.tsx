import { Alert } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SectionBlock, SectionCard } from '../../../shared/ui'
import { PreferencesUnready } from './PreferencesUnready'
import { useRegionalPreferences } from '../usePreferences'
import type { RegionalPreferencesModel } from '../usePreferences'
import { TimeZoneSection } from './TimeZoneSection'

function RegionalContent({ model }: { readonly model: RegionalPreferencesModel }): ReactElement {
  const { t } = useTranslation()
  const timeZone = model.timeZone.data

  if (model.timeZone.isError || timeZone === undefined) {
    return <PreferencesUnready failed={model.timeZone.isError} onRetry={model.retry} />
  }

  const confirmedZone = timeZone.zone ?? timeZone.effectiveZone

  return (
    <>
      {model.saveFailed ? (
        <SectionBlock>
          <Alert color="red">{t('profile.saveError')}</Alert>
        </SectionBlock>
      ) : null}
      <TimeZoneSection
        key={`${confirmedZone}:${String(model.zoneRestoreKey)}`}
        value={confirmedZone}
        effectiveZone={timeZone.effectiveZone}
        hasOwnZone={Boolean(timeZone.zone)}
        error={model.zoneError}
        onSave={model.selectZone}
        onReset={model.resetZone}
      />
    </>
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
