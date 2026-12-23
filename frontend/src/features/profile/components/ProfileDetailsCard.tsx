import { Alert, Button, Text } from '@mantine/core'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { GetMeResponse } from '../../../shared/api/generated/types'
import { SectionBlock, SectionCard, SettingRow, TOUCH_TARGET_REM } from '../../../shared/ui'

function loginMethodLabel(method: GetMeResponse['loginMethod']): string {
  return method === 'LOCAL' ? 'profile.loginMethod.local' : 'profile.loginMethod.oidc'
}

function ProfileFields({ person }: { readonly person: GetMeResponse }): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <SettingRow label={t('profile.displayName')}>
        <Text>{person.displayName}</Text>
      </SettingRow>
      <SettingRow label={t('profile.loginMethod.label')}>
        <Text>{t(loginMethodLabel(person.loginMethod))}</Text>
      </SettingRow>
    </>
  )
}

function ProfileFailure({ onRetry }: { readonly onRetry: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" title={t('profile.loadError')}>
      <Button variant="default" onClick={onRetry} style={{ minHeight: TOUCH_TARGET_REM }}>
        {t('common.tryAgain')}
      </Button>
    </Alert>
  )
}

// The profile shows exactly the fields the current API returns; editing a
// display name has no server operation yet, so this card is read-only.
export function ProfileDetailsCard({
  person,
}: {
  readonly person: UseQueryResult<GetMeResponse>
}): ReactElement {
  const { t } = useTranslation()
  const heading = t('profile.heading')

  if (person.isPending) {
    return (
      <SectionCard heading={heading}>
        <SectionBlock>
          <Text c="dimmed">{t('profile.loading')}</Text>
        </SectionBlock>
      </SectionCard>
    )
  }

  if (person.isError) {
    return (
      <SectionCard heading={heading}>
        <SectionBlock>
          <ProfileFailure
            onRetry={() => {
              void person.refetch()
            }}
          />
        </SectionBlock>
      </SectionCard>
    )
  }

  return (
    <SectionCard heading={heading}>
      <ProfileFields person={person.data} />
    </SectionCard>
  )
}
