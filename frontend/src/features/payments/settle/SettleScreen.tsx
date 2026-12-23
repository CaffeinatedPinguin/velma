import { Alert, Button, Skeleton, Stack } from '@mantine/core'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMonthResponse } from '../../../shared/api/generated/types'
import { useBusinessDate } from '../../../shared/date'
import { filtersOfAddress } from '../components/paymentFilters'
import { usePaymentDashboard } from '../dashboard/api/dashboard.queries'
import { PaymentsRoutePath } from '../model'
import { queueOf } from './queueModel'
import { SettleSession } from './SettleSession'

/** The scope of the month view that lists every payment; the other one is the default. */
const ALL_SCOPE = 'all'

interface SettleScreenProps {
  readonly timeZone: string
  /** The month view's filters the session was opened with; closing returns to them. */
  readonly search: SettleSearch
}

/** What the address carries from the month view: the month, scope and filters. */
export interface SettleSearch {
  readonly month?: string | undefined
  readonly scope?: string | undefined
  readonly tags?: string[] | undefined
  readonly methods?: string[] | undefined
  readonly settle?: string[] | undefined
}

function Loading(): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="xs" aria-busy="true" aria-label={t('payments.settle.loading')}>
      <Skeleton height="2rem" width="30%" />
      <Skeleton height="2.5rem" />
      <Skeleton height="12rem" />
    </Stack>
  )
}

/** The first answer only: the queue is fixed when the session starts, later refetches are ignored. */
function useFirstValue<Value>(value: Value | undefined): Value | undefined {
  const [first, setFirst] = useState(value)
  if (first === undefined && value !== undefined) {
    setFirst(value)
  }
  return first
}

/**
 * The settle session at /payments/settle: loads the month of today with the
 * filters of the address, takes the payments to pay now, and runs the session on
 * that fixed queue.
 */
export function SettleScreen({ timeZone, search }: SettleScreenProps): ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const today = useBusinessDate(timeZone)
  const query = usePaymentDashboard({ month: undefined, filters: filtersOfAddress(search) }, today)
  // A cached answer may be stale (a payment settled on another screen): the queue
  // starts from an answer fetched after this screen mounted, and from none other.
  const fresh =
    query.isFetchedAfterMount && !query.isFetching && !query.isError ? query.data : undefined
  const first: PaymentMonthResponse | undefined = useFirstValue(fresh)
  if (first === undefined) {
    return query.isError ? (
      <Alert color="red" role="alert" title={t('payments.settle.loadError')}>
        <Button
          variant="default"
          onClick={() => {
            void query.refetch()
          }}
        >
          {t('payments.settle.retry')}
        </Button>
      </Alert>
    ) : (
      <Loading />
    )
  }
  return (
    <SettleSession
      items={queueOf(first.rows)}
      timeZone={timeZone}
      onClose={() => {
        void navigate({
          to: PaymentsRoutePath.MONTH,
          search: {
            month: search.month,
            scope: search.scope === ALL_SCOPE ? ALL_SCOPE : undefined,
            open: undefined,
            add: undefined,
            tags: search.tags,
            methods: search.methods,
            settle: search.settle,
          },
        })
      }}
    />
  )
}
