import { Button, Skeleton, Stack } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentStatisticsResponse } from '../../../shared/api/generated/types'
import { EmptyState, MOBILE_QUERY } from '../../../shared/ui'
import { hasPaymentFilters } from '../components/paymentFilters'
import type { PaymentFilterValue } from '../components/paymentFilters'
import { TotalAmount } from '../components/TotalAmount'
import dashboardStyles from '../dashboard/dashboard.module.css'
import { formatMoney } from '../format/money'
import { StatisticsAccordion, StatisticsTable } from './StatisticsTable'

const SKELETON_ROWS = 5

export function StatisticsLoading(): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="xs" aria-busy="true" aria-label={t('payments.statistics.loading')}>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} height="2.75rem" />
      ))}
    </Stack>
  )
}

function Summary({ data }: { readonly data: PaymentStatisticsResponse }): ReactElement {
  const { t, i18n } = useTranslation()

  return (
    <section className={`${dashboardStyles.strip ?? ''} ${dashboardStyles.two ?? ''}`}>
      <div className={dashboardStyles.tile}>
        <span className={dashboardStyles.caption}>{t('payments.statistics.settledInWindow')}</span>
        <div className={dashboardStyles.sums}>
          {data.tables.map((table) => (
            <TotalAmount
              key={table.currency ?? 'none'}
              total={table.grandTotal}
              currency={table.currency}
            />
          ))}
        </div>
      </div>
      <div className={dashboardStyles.tile}>
        <span className={dashboardStyles.caption}>{t('payments.statistics.average')}</span>
        <div className={`${dashboardStyles.sums ?? ''} ${dashboardStyles.small ?? ''}`}>
          {data.tables.map((table) => (
            <span key={table.currency ?? 'none'}>
              {table.currency === null || table.currency === undefined
                ? table.averagePerMonth
                : formatMoney(table.averagePerMonth, table.currency, i18n.language)}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

interface EmptyProps {
  readonly filters: PaymentFilterValue
  readonly onClear: () => void
}

function NoTables({ filters, onClear }: EmptyProps): ReactElement {
  const { t } = useTranslation()

  if (!hasPaymentFilters(filters)) {
    return (
      <EmptyState
        title={t('payments.statistics.emptyTitle')}
        message={t('payments.statistics.emptyMessage')}
      />
    )
  }

  return (
    <EmptyState
      title={t('payments.statistics.noMatchTitle')}
      message={t('payments.statistics.noMatchMessage')}
    >
      <Button variant="default" style={{ alignSelf: 'center' }} onClick={onClear}>
        {t('payments.statistics.clearFilters')}
      </Button>
    </EmptyState>
  )
}

interface BodyProps extends EmptyProps {
  readonly data: PaymentStatisticsResponse
}

/** The sums of the window and a table (a folding list on a phone) per currency. */
export function StatisticsBody({ data, filters, onClear }: BodyProps): ReactElement {
  const phone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })

  if (data.tables.length === 0) {
    return <NoTables filters={filters} onClear={onClear} />
  }

  const View = phone ? StatisticsAccordion : StatisticsTable

  return (
    <>
      <Summary data={data} />
      {data.tables.map((table) => (
        <View
          key={table.currency ?? 'none'}
          table={table}
          months={data.months}
          skipped={data.skipped}
        />
      ))}
    </>
  )
}
