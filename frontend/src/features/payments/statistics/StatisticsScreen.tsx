import { Alert, Button, Stack } from '@mantine/core'
import { useNavigate } from '@tanstack/react-router'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentStatisticsResponse } from '../../../shared/api/generated/types'
import { useBusinessDate } from '../../../shared/date'
import { PageHeader } from '../../../shared/ui'
import { useTags } from '../../tags'
import {
  filtersOfAddress,
  filtersToAddress,
  NO_PAYMENT_FILTERS,
} from '../components/paymentFilters'
import type { ChoiceOption, PaymentFilterValue } from '../components/paymentFilters'
import { addMonths, monthOfDate } from '../format/months'
import { usePaymentMethods } from '../methods/api/methods.queries'
import { PaymentsRoutePath } from '../model'
import { usePaymentStatistics } from './api/statistics.queries'
import { StatisticsBody, StatisticsLoading } from './StatisticsBody'
import { StatisticsToolbar, WINDOW_MONTHS } from './StatisticsToolbar'

/** What the address keeps of the statistics (see `paymentsStatisticsSearchSchema`). */
export interface StatisticsSearch {
  from?: string
  tags?: string[]
  methods?: string[]
  settle?: string[]
}

function Failure({ onRetry }: { readonly onRetry: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" role="alert" title={t('payments.statistics.loadError')}>
      <Button variant="default" onClick={onRetry}>
        {t('payments.statistics.retry')}
      </Button>
    </Alert>
  )
}

interface ResultProps {
  readonly query: UseQueryResult<PaymentStatisticsResponse>
  readonly filters: PaymentFilterValue
  readonly onClear: () => void
}

function Result({ query, filters, onClear }: ResultProps): ReactElement {
  if (query.data !== undefined) {
    return <StatisticsBody data={query.data} filters={filters} onClear={onClear} />
  }

  if (query.isError) {
    return (
      <Failure
        onRetry={() => {
          void query.refetch()
        }}
      />
    )
  }

  return <StatisticsLoading />
}

function useFilterOptions(): { tags: ChoiceOption[]; methods: ChoiceOption[] } {
  const tags = useTags().data ?? []
  const methods = usePaymentMethods(false).data ?? []

  return {
    tags: tags.map((tag) => ({ value: tag.id, label: tag.name })),
    methods: methods.map((method) => ({ value: method.id, label: method.name })),
  }
}

interface StatisticsScreenProps {
  /** The IANA zone of the person; the window that ends with the month of today is the default. */
  readonly timeZone: string
  readonly search: StatisticsSearch
}

/** Moves the window and the filters in the address; the default window leaves no trace. */
function useGo(defaultFirst: string): (from: string, filters: PaymentFilterValue) => void {
  const navigate = useNavigate()

  return (from, filters) => {
    void navigate({
      to: PaymentsRoutePath.STATISTICS,
      search: { ...(from === defaultFirst ? {} : { from }), ...filtersToAddress(filters) },
    })
  }
}

/** The settled amounts of six months, a table per currency; the window moves in the address. */
export function StatisticsScreen({ timeZone, search }: StatisticsScreenProps): ReactElement {
  const { t } = useTranslation()
  const today = useBusinessDate(timeZone)
  const thisMonth = monthOfDate(today)
  const defaultFirst = addMonths(thisMonth, -(WINDOW_MONTHS - 1))
  const first = search.from ?? defaultFirst
  const filters = filtersOfAddress(search)
  const options = useFilterOptions()
  const query = usePaymentStatistics({ from: search.from, filters }, today)
  const go = useGo(defaultFirst)

  return (
    <Stack gap="md">
      <PageHeader title={t('payments.statistics.title')} meta={t('payments.statistics.meta')} />
      <StatisticsToolbar
        first={first}
        isLatest={addMonths(first, WINDOW_MONTHS - 1) >= thisMonth}
        filters={filters}
        tagOptions={options.tags}
        methodOptions={options.methods}
        onMove={(count) => {
          go(addMonths(first, count), filters)
        }}
        onFilters={(next) => {
          go(first, next)
        }}
      />
      <Result
        query={query}
        filters={filters}
        onClear={() => {
          go(first, NO_PAYMENT_FILTERS)
        }}
      />
    </Stack>
  )
}
