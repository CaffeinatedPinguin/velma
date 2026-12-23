import { Alert, Button, Skeleton, Stack } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { PaymentStatus } from '../../../shared/api/generated/enums'
import type { PaymentServiceOccurrenceResponse } from '../../../shared/api/generated/types'
import { EmptyState } from '../../../shared/ui'
import { MoneyText } from '../components/MoneyText'
import { PaymentsRoutePath } from '../model'
import { useServiceHistory } from './api/services.queries'
import { shortDate } from './format'
import styles from './services.module.css'

const HistoryStatus = {
  OPEN: 'open',
  OVERDUE: 'overdue',
  AWAITING_INVOICE: 'awaitingInvoice',
  PAID_MANUAL: 'paidManual',
  AUTO_SETTLED: 'autoSettled',
  SKIPPED: 'skipped',
} as const

type HistoryStatus = (typeof HistoryStatus)[keyof typeof HistoryStatus]

const OF_PAYMENT_STATUS = {
  [PaymentStatus.PAID_MANUAL]: HistoryStatus.PAID_MANUAL,
  [PaymentStatus.AUTO_SETTLED]: HistoryStatus.AUTO_SETTLED,
  [PaymentStatus.SKIPPED]: HistoryStatus.SKIPPED,
  [PaymentStatus.AWAITING_INVOICE]: HistoryStatus.AWAITING_INVOICE,
} as const

/** The state a line shows: settled, skipped and waiting ones as they are; an expected one is open or overdue. */
function statusOf(line: PaymentServiceOccurrenceResponse): HistoryStatus {
  if (line.status === PaymentStatus.EXPECTED) {
    return line.overdue ? HistoryStatus.OVERDUE : HistoryStatus.OPEN
  }

  return OF_PAYMENT_STATUS[line.status]
}

interface LineProps {
  readonly line: PaymentServiceOccurrenceResponse
  readonly today: string
}

function HistoryLine({ line, today }: LineProps): ReactElement {
  const { t, i18n } = useTranslation()
  const status = statusOf(line)
  const date = line.dueDate ?? line.expectedDate

  return (
    <li>
      <Link
        className={styles.historyRow}
        to={PaymentsRoutePath.OCCURRENCE}
        params={{ occurrenceId: line.id }}
      >
        <span>
          {date === null || date === undefined ? '' : shortDate(date, i18n.language, today)}
        </span>
        <span
          className={styles.historyStatus}
          data-tone={status === HistoryStatus.OVERDUE ? 'danger' : undefined}
        >
          {t(`payments.services.history.status.${status}`)}
          {line.title === null || line.title === undefined ? '' : ` · ${line.title}`}
        </span>
        <MoneyText amount={line.amount ?? null} currency={line.currency ?? null} />
      </Link>
    </li>
  )
}

interface TabProps {
  readonly serviceId: string
  readonly today: string
}

function HistoryFailure({ onRetry }: { readonly onRetry: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" role="alert" title={t('payments.services.history.loadError')} m="md">
      <Button variant="default" onClick={onRetry}>
        {t('payments.services.retry')}
      </Button>
    </Alert>
  )
}

function HistoryLoading(): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="xs" p="md" aria-busy="true" aria-label={t('payments.services.history.loading')}>
      <Skeleton height="2.75rem" />
      <Skeleton height="2.75rem" />
    </Stack>
  )
}

interface LinesProps {
  readonly lines: readonly PaymentServiceOccurrenceResponse[]
  readonly today: string
  readonly more: ReactElement | null
}

function HistoryLines({ lines, today, more }: LinesProps): ReactElement {
  const { t } = useTranslation()

  return (
    <div>
      <h3 className={`${styles.blockTitle ?? ''} ${styles.block ?? ''}`}>
        {t('payments.services.history.title')}
      </h3>
      <ul className={styles.history}>
        {lines.map((line) => (
          <HistoryLine key={line.id} line={line} today={today} />
        ))}
      </ul>
      {more}
    </div>
  )
}

/** The "Historia" tab: the payments of the service in pages, "Pokaż kolejne" adds the next. */
export function ServiceHistoryTab({ serviceId, today }: TabProps): ReactElement {
  const { t } = useTranslation()
  const history = useServiceHistory(serviceId)

  if (history.isPending) {
    return <HistoryLoading />
  }

  if (history.isError) {
    return (
      <HistoryFailure
        onRetry={() => {
          void history.refetch()
        }}
      />
    )
  }

  const lines = history.data.pages.flatMap((page) => page.items)

  if (lines.length === 0) {
    return (
      <EmptyState
        title={t('payments.services.history.emptyTitle')}
        message={t('payments.services.history.emptyMessage')}
      />
    )
  }

  const more = history.hasNextPage ? (
    <Stack p="md">
      <Button
        variant="default"
        loading={history.isFetchingNextPage}
        onClick={() => {
          void history.fetchNextPage()
        }}
      >
        {t('payments.services.history.more')}
      </Button>
    </Stack>
  ) : null

  return <HistoryLines lines={lines} today={today} more={more} />
}
