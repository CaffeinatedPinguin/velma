import { Alert } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMonthResponse } from '../../../shared/api/generated/types'
import { Notice } from '../occurrences/useOccurrenceActions'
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
  readonly timeZone: string
  readonly nav: MonthNavigation
}

function ActionNotice({ notice }: { readonly notice: Notice | null }): ReactElement | null {
  const { t } = useTranslation()

  if (notice === null || notice === Notice.NONE) {
    return null
  }

  const settled = notice === Notice.ALREADY_SETTLED

  return (
    <Alert
      color={settled ? 'blue' : 'red'}
      role={settled ? 'status' : 'alert'}
      title={settled ? t('payments.occurrences.notice.alreadySettledTitle') : undefined}
    >
      {t(
        settled
          ? 'payments.occurrences.notice.alreadySettledText'
          : 'payments.occurrences.notice.actionFailed',
      )}
    </Alert>
  )
}

function Rows({ data, view, today, timeZone, nav }: BodyProps): ReactElement {
  const [notice, setNotice] = useState<Notice | null>(null)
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
      <ActionNotice notice={notice} />
      {groups.length === 0 ? null : (
        <DashboardTable
          groups={groups}
          today={today}
          timeZone={timeZone}
          openId={view.open}
          onOpen={(row) => {
            nav.openRow(row.id, false)
          }}
          onNotice={setNotice}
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
