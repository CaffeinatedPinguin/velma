import { Alert, Button, Skeleton, Stack } from '@mantine/core'
import { useNavigate } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../../shared/ui'
import { hasPaymentFilters, NO_PAYMENT_FILTERS } from '../components/paymentFilters'
import { PaymentsRoutePath } from '../model'
import { MonthScope } from './monthSearch'
import type { MonthView } from './monthSearch'
import type { MonthNavigation } from './useMonthNavigation'

const SKELETON_ROWS = 4

export function DashboardLoading(): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="xs" aria-busy="true" aria-label={t('payments.dashboard.loading')}>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} height="2.75rem" />
      ))}
    </Stack>
  )
}

export function DashboardFailure({ onRetry }: { readonly onRetry: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" role="alert" title={t('payments.dashboard.loadError')}>
      {t('payments.dashboard.loadErrorHint')}{' '}
      <Button variant="default" onClick={onRetry}>
        {t('payments.dashboard.retry')}
      </Button>
    </Alert>
  )
}

interface StateProps {
  readonly view: MonthView
  readonly nav: MonthNavigation
}

/** A month with no payment: filters that match nothing, or a month that is empty. */
export function DashboardEmpty({ view, nav }: StateProps): ReactElement {
  const { t } = useTranslation()

  if (hasPaymentFilters(view.filters)) {
    return (
      <EmptyState
        title={t('payments.dashboard.empty.noMatchTitle')}
        message={t('payments.dashboard.empty.noMatchMessage')}
      >
        <Button
          variant="default"
          style={{ alignSelf: 'center' }}
          onClick={() => {
            nav.setView({ ...view, filters: NO_PAYMENT_FILTERS })
          }}
        >
          {t('payments.dashboard.empty.clearFilters')}
        </Button>
      </EmptyState>
    )
  }

  return (
    <EmptyState
      title={t('payments.dashboard.empty.monthTitle')}
      message={t('payments.dashboard.empty.monthMessage')}
    >
      <Button
        style={{ alignSelf: 'center' }}
        onClick={() => {
          nav.show({ kind: 'add' })
        }}
      >
        {t('payments.dashboard.add')}
      </Button>
    </EmptyState>
  )
}

/** Only settled or skipped payments are left and the scope is "to handle". */
export function DashboardDone({ view, nav }: StateProps): ReactElement {
  const { t } = useTranslation()

  return (
    <EmptyState
      title={t('payments.dashboard.empty.doneTitle')}
      message={t('payments.dashboard.empty.doneMessage')}
    >
      <Button
        variant="default"
        style={{ alignSelf: 'center' }}
        onClick={() => {
          nav.setView({ ...view, scope: MonthScope.ALL })
        }}
      >
        {t('payments.dashboard.empty.showAll')}
      </Button>
    </EmptyState>
  )
}

export function DashboardFirstRun({ nav }: { readonly nav: MonthNavigation }): ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <EmptyState
      title={t('payments.dashboard.firstRun.title')}
      message={t('payments.dashboard.firstRun.message')}
    >
      <Stack gap="xs" align="center">
        <Button
          onClick={() => {
            void navigate({ to: PaymentsRoutePath.SERVICE_NEW })
          }}
        >
          {t('payments.dashboard.firstRun.addService')}
        </Button>
        <Button
          variant="default"
          onClick={() => {
            nav.show({ kind: 'add' })
          }}
        >
          {t('payments.dashboard.add')}
        </Button>
      </Stack>
    </EmptyState>
  )
}
