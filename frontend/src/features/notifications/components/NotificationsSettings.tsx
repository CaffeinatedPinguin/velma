import { Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SectionCard } from '../../../shared/ui'
import { PushoverSection } from './PushoverSection'

// One block per notification method; a later method is one more line here, so
// the section never needs a registry.
export function NotificationsSettings(): ReactElement {
  const { t } = useTranslation()
  return (
    <SectionCard heading={t('notifications.heading')}>
      <Stack gap="lg">
        <PushoverSection />
      </Stack>
    </SectionCard>
  )
}
