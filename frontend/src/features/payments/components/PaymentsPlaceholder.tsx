import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState, PageHeader } from '../../../shared/ui'

interface PaymentsPlaceholderProps {
  /** The i18n key of the screen title. */
  readonly titleKey: string
}

/**
 * A stand-in until the screen is built. The agent that builds a screen replaces
 * the component that renders this, not this file.
 */
export function PaymentsPlaceholder({ titleKey }: PaymentsPlaceholderProps): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      <PageHeader title={t(titleKey)} meta={null} />
      <EmptyState title={t(titleKey)} message={t('payments.nav.placeholder')} />
    </>
  )
}
