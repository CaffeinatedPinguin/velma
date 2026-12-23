import { Stack } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { PaymentMonthResponse } from '../../../shared/api/generated/types'
import { useBusinessDate } from '../../../shared/date'
import { DiscardChangesDialog, inspectorStyles, MOBILE_QUERY } from '../../../shared/ui'
import { useTags } from '../../tags'
import { hasPaymentFilters } from '../components/paymentFilters'
import type { ChoiceOption } from '../components/paymentFilters'
import { monthOfDate } from '../format/months'
import { usePaymentMethods } from '../methods/api/methods.queries'
import { usePaymentDashboard } from './api/dashboard.queries'
import { DashboardBody } from './DashboardBody'
import { DashboardHeader } from './DashboardHeader'
import { DashboardPanel } from './DashboardPanel'
import { DashboardFailure, DashboardLoading } from './DashboardStates'
import { isFirstRun } from './firstRun'
import { DashboardStrip } from './DashboardStrip'
import { DashboardToolbar } from './DashboardToolbar'
import { shownMonth, viewOf } from './monthSearch'
import type { MonthSearch, MonthView } from './monthSearch'
import { useMonthNavigation } from './useMonthNavigation'
import type { MonthNavigation } from './useMonthNavigation'

function useFilterOptions(): { tags: ChoiceOption[]; methods: ChoiceOption[] } {
  const tags = useTags().data ?? []
  const methods = usePaymentMethods(false).data ?? []

  return {
    tags: tags.map((tag) => ({ value: tag.id, label: tag.name })),
    methods: methods.map((method) => ({ value: method.id, label: method.name })),
  }
}

interface ContentProps {
  readonly query: UseQueryResult<PaymentMonthResponse>
  readonly view: MonthView
  readonly today: string
  readonly timeZone: string
  readonly nav: MonthNavigation
}

function Content({ query, view, today, timeZone, nav }: ContentProps): ReactElement {
  if (query.data !== undefined) {
    return (
      <DashboardBody data={query.data} view={view} today={today} timeZone={timeZone} nav={nav} />
    )
  }

  if (query.isError) {
    return (
      <DashboardFailure
        onRetry={() => {
          void query.refetch()
        }}
      />
    )
  }

  return <DashboardLoading />
}

function Main(props: ContentProps): ReactElement {
  const { query, view, today, nav } = props
  const options = useFilterOptions()
  const month = shownMonth(view, today)
  const firstRun =
    query.data !== undefined && isFirstRun(query.data, hasPaymentFilters(view.filters))

  return (
    <Stack gap="md">
      <DashboardHeader data={query.data} view={view} today={today} nav={nav} />
      {firstRun || query.data === undefined ? null : <DashboardStrip data={query.data} />}
      {firstRun ? null : (
        <DashboardToolbar
          view={view}
          month={month}
          isCurrent={month === monthOfDate(today)}
          tagOptions={options.tags}
          methodOptions={options.methods}
          onChange={nav.setView}
        />
      )}
      <Content {...props} />
    </Stack>
  )
}

interface DashboardScreenProps {
  /** The IANA zone of the person; "today" is its calendar date. */
  readonly timeZone: string
  readonly search: MonthSearch
}

/**
 * The month of payments: a summary strip, the toolbar, one table grouped by due
 * date and the three earlier sums. A payment opens in the inspector beside the
 * table, or on its own screen on a phone.
 */
export function DashboardScreen({ timeZone, search }: DashboardScreenProps): ReactElement {
  const today = useBusinessDate(timeZone)
  const phone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const view = viewOf(search)
  const nav = useMonthNavigation(view, today, phone)
  const query = usePaymentDashboard(
    { month: view.month ?? undefined, filters: view.filters },
    today,
  )
  const panelOpen = view.adding || view.open !== null

  return (
    <div className={inspectorStyles.layout} data-editor-open={panelOpen ? true : undefined}>
      <div className={inspectorStyles.content}>
        <Main query={query} view={view} today={today} timeZone={timeZone} nav={nav} />
      </div>
      {panelOpen ? (
        <div className={inspectorStyles.panel}>
          <DashboardPanel view={view} timeZone={timeZone} nav={nav} />
        </div>
      ) : null}
      {nav.asking ? <DiscardChangesDialog onCancel={nav.cancel} onDiscard={nav.confirm} /> : null}
    </div>
  )
}
