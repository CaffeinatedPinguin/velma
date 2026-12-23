import type { ReactElement } from 'react'
import type { PaymentMonthResponse } from '../../../shared/api/generated/types'
import { hasPaymentFilters } from '../components/paymentFilters'
import { DashboardHistory } from './DashboardHistory'
import { DashboardPlanned } from './DashboardPlanned'
import { DashboardDone, DashboardEmpty, DashboardFirstRun } from './DashboardStates'
import { isFirstRun } from './firstRun'
import { DashboardTable } from './DashboardTable'
import { groupRows } from './groups'
import { MonthScope } from './monthSearch'
import type { MonthView } from './monthSearch'
import type { MonthNavigation } from './useMonthNavigation'

interface BodyProps {
  readonly data: PaymentMonthResponse
  readonly view: MonthView
  readonly today: string
  readonly nav: MonthNavigation
}

function Rows({ data, view, today, nav }: BodyProps): ReactElement {
  const groups = groupRows(data.rows, view.scope === MonthScope.ALL)
  if (groups.length === 0 && data.projections.length === 0) {
    return data.rows.length > 0 ? (
      <DashboardDone view={view} nav={nav} />
    ) : (
      <DashboardEmpty view={view} nav={nav} />
    )
  }
  return (
    <>
      {groups.length === 0 ? null : (
        <DashboardTable
          groups={groups}
          today={today}
          openId={view.open}
          onOpen={(row) => {
            nav.openRow(row.id, false)
          }}
          onFill={(row) => {
            nav.openRow(row.id, true)
          }}
        />
      )}
      {data.projections.length === 0 ? null : (
        <DashboardPlanned items={data.projections} today={today} />
      )}
    </>
  )
}

/** The table or the state that replaces it, and the earlier months below. */
export function DashboardBody(props: BodyProps): ReactElement {
  if (isFirstRun(props.data, hasPaymentFilters(props.view.filters))) {
    return <DashboardFirstRun nav={props.nav} />
  }
  return (
    <>
      <Rows {...props} />
      <DashboardHistory history={props.data.history} />
    </>
  )
}
