import { Alert, Button, Skeleton, Stack } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import { useNavigate } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentStatisticsResponse } from '../../../shared/api/generated/types'
import { useBusinessDate } from '../../../shared/date'
import {
  EmptyState,
  MOBILE_QUERY,
  PageHeader,
  TooltipActionIcon,
  TOUCH_TARGET_REM,
} from '../../../shared/ui'
import { useTags } from '../../tags/api/tags.queries'
import { PaymentFilters } from '../components/PaymentFilters'
import {
  filtersOfAddress,
  filtersToAddress,
  hasPaymentFilters,
  NO_PAYMENT_FILTERS,
} from '../components/paymentFilters'
import type { ChoiceOption, PaymentFilterValue } from '../components/paymentFilters'
import { TotalAmount } from '../components/TotalAmount'
import dashboardStyles from '../dashboard/dashboard.module.css'
import { formatMoney } from '../format/money'
import { addMonths, monthOfDate, monthRange } from '../format/months'
import { usePaymentMethods } from '../methods/api/methods.queries'
import { PaymentsRoutePath } from '../model'
import { usePaymentStatistics } from './api/statistics.queries'
import { StatisticsAccordion, StatisticsTable } from './StatisticsTable'

/** The months of one window. */
const WINDOW_MONTHS = 6
const SKELETON_ROWS = 5

/** What the address keeps of the statistics (see `paymentsStatisticsSearchSchema`). */
export interface StatisticsSearch {
  from?: string | undefined
  tags?: string[] | undefined
  methods?: string[] | undefined
  settle?: string[] | undefined
}

function Loading(): ReactElement {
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

function Tables({
  data,
  filters,
  onClear,
}: {
  readonly data: PaymentStatisticsResponse
  readonly filters: PaymentFilterValue
  readonly onClear: () => void
}): ReactElement {
  const { t } = useTranslation()
  const phone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  if (data.tables.length === 0) {
    return hasPaymentFilters(filters) ? (
      <EmptyState
        title={t('payments.statistics.noMatchTitle')}
        message={t('payments.statistics.noMatchMessage')}
      >
        <Button variant="default" style={{ alignSelf: 'center' }} onClick={onClear}>
          {t('payments.statistics.clearFilters')}
        </Button>
      </EmptyState>
    ) : (
      <EmptyState
        title={t('payments.statistics.emptyTitle')}
        message={t('payments.statistics.emptyMessage')}
      />
    )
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

interface ToolbarProps {
  readonly first: string
  readonly isLatest: boolean
  readonly filters: PaymentFilterValue
  readonly tagOptions: readonly ChoiceOption[]
  readonly methodOptions: readonly ChoiceOption[]
  readonly onMove: (count: number) => void
  readonly onFilters: (filters: PaymentFilterValue) => void
}

function Toolbar({
  first,
  isLatest,
  filters,
  tagOptions,
  methodOptions,
  onMove,
  onFilters,
}: ToolbarProps): ReactElement {
  const { t, i18n } = useTranslation()
  return (
    <div className={dashboardStyles.toolbar}>
      <div
        className={dashboardStyles.monthNav}
        role="group"
        aria-label={t('payments.statistics.window')}
      >
        <TooltipActionIcon
          variant="subtle"
          color="gray"
          size={TOUCH_TARGET_REM}
          label={t('payments.statistics.earlier')}
          onClick={() => {
            onMove(-WINDOW_MONTHS)
          }}
        >
          <IconChevronLeft size="1.25rem" aria-hidden />
        </TooltipActionIcon>
        <span
          className={`${dashboardStyles.monthName ?? ''} ${dashboardStyles.wide ?? ''}`}
          aria-live="polite"
        >
          {monthRange(first, addMonths(first, WINDOW_MONTHS - 1), i18n.language)}
        </span>
        <TooltipActionIcon
          variant="subtle"
          color="gray"
          size={TOUCH_TARGET_REM}
          label={t('payments.statistics.later')}
          disabled={isLatest}
          onClick={() => {
            onMove(WINDOW_MONTHS)
          }}
        >
          <IconChevronRight size="1.25rem" aria-hidden />
        </TooltipActionIcon>
      </div>
      <PaymentFilters
        single
        tagOptions={tagOptions}
        methodOptions={methodOptions}
        filters={filters}
        onChange={onFilters}
      />
    </div>
  )
}

interface StatisticsScreenProps {
  /** The IANA zone of the person; the window that ends with the month of today is the default. */
  readonly timeZone: string
  readonly search: StatisticsSearch
}

/** The settled amounts of six months, a table per currency; the window moves in the address. */
export function StatisticsScreen({ timeZone, search }: StatisticsScreenProps): ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const today = useBusinessDate(timeZone)
  const thisMonth = monthOfDate(today)
  const defaultFirst = addMonths(thisMonth, -(WINDOW_MONTHS - 1))
  const first = search.from ?? defaultFirst
  const filters = filtersOfAddress(search)
  const tags = useTags().data ?? []
  const methods = usePaymentMethods(false).data ?? []
  const query = usePaymentStatistics({ from: search.from, filters }, today)
  const go = (from: string, next: PaymentFilterValue): void => {
    void navigate({
      to: PaymentsRoutePath.STATISTICS,
      search: { ...(from === defaultFirst ? {} : { from }), ...filtersToAddress(next) },
    })
  }
  return (
    <Stack gap="md">
      <PageHeader title={t('payments.statistics.title')} meta={t('payments.statistics.meta')} />
      <Toolbar
        first={first}
        isLatest={addMonths(first, WINDOW_MONTHS - 1) >= thisMonth}
        filters={filters}
        tagOptions={tags.map((tag) => ({ value: tag.id, label: tag.name }))}
        methodOptions={methods.map((method) => ({ value: method.id, label: method.name }))}
        onMove={(count) => {
          go(addMonths(first, count), filters)
        }}
        onFilters={(next) => {
          go(first, next)
        }}
      />
      {query.data !== undefined ? (
        <Tables
          data={query.data}
          filters={filters}
          onClear={() => {
            go(first, NO_PAYMENT_FILTERS)
          }}
        />
      ) : query.isError ? (
        <Alert color="red" role="alert" title={t('payments.statistics.loadError')}>
          <Button
            variant="default"
            onClick={() => {
              void query.refetch()
            }}
          >
            {t('payments.statistics.retry')}
          </Button>
        </Alert>
      ) : (
        <Loading />
      )}
    </Stack>
  )
}
