import { Alert, Button, Skeleton, Stack } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { useNavigate } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMonthResponse } from '../../../shared/api/generated/types'
import { useBusinessDate } from '../../../shared/date'
import {
  DiscardChangesDialog,
  EmptyState,
  inspectorStyles,
  MOBILE_QUERY,
  PageHeader,
} from '../../../shared/ui'
import { useTags } from '../../tags/api/tags.queries'
import { hasPaymentFilters, NO_PAYMENT_FILTERS } from '../components/paymentFilters'
import type { ChoiceOption } from '../components/paymentFilters'
import { monthOfDate } from '../format/months'
import { usePaymentMethods } from '../methods/api/methods.queries'
import { OccurrenceInspector } from '../occurrences/OccurrenceInspector'
import { PaymentForm } from '../occurrences/PaymentForm'
import { PaymentsRoutePath } from '../model'
import { usePaymentDashboard } from './api/dashboard.queries'
import { DashboardHistory } from './DashboardHistory'
import { DashboardPlanned } from './DashboardPlanned'
import { DashboardStrip } from './DashboardStrip'
import { DashboardTable } from './DashboardTable'
import { DashboardToolbar } from './DashboardToolbar'
import { groupRows } from './groups'
import { carriedSearch, MonthScope, shownMonth, viewOf } from './monthSearch'
import type { MonthSearch, MonthView } from './monthSearch'
import { useMonthNavigation } from './useMonthNavigation'
import type { MonthNavigation } from './useMonthNavigation'

const SKELETON_ROWS = 4

function Loading(): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="xs" aria-busy="true" aria-label={t('payments.dashboard.loading')}>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} height="2.75rem" />
      ))}
    </Stack>
  )
}

function Failure({ onRetry }: { readonly onRetry: () => void }): ReactElement {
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

/** Nothing at all yet: no service, no payment, no history. */
function isFirstRun(data: PaymentMonthResponse, filtered: boolean): boolean {
  return (
    !filtered &&
    data.rows.length === 0 &&
    data.projections.length === 0 &&
    data.owed.queueCount === 0 &&
    data.owed.awaitingCount === 0 &&
    data.averageMonthlyCost.length === 0 &&
    data.history.every((entry) => entry.currencies.every((item) => !item.settled.hasData))
  )
}

interface ListProps {
  readonly data: PaymentMonthResponse
  readonly view: MonthView
  readonly today: string
  readonly nav: MonthNavigation
}

function Empty({ view, nav }: ListProps): ReactElement {
  const { t } = useTranslation()
  const add = (): void => {
    nav.show({ kind: 'add' })
  }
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
      <Button style={{ alignSelf: 'center' }} onClick={add}>
        {t('payments.dashboard.add')}
      </Button>
    </EmptyState>
  )
}

function FirstRun({ nav }: { readonly nav: MonthNavigation }): ReactElement {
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

function Rows({ data, view, today, nav }: ListProps): ReactElement | null {
  const { t } = useTranslation()
  const withClosed = view.scope === MonthScope.ALL
  const groups = groupRows(data.rows, withClosed)
  if (groups.length === 0 && data.projections.length === 0) {
    return data.rows.length > 0 ? (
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
    ) : (
      <Empty data={data} view={view} today={today} nav={nav} />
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

function Content({ data, view, today, nav }: ListProps): ReactElement {
  if (isFirstRun(data, hasPaymentFilters(view.filters))) {
    return <FirstRun nav={nav} />
  }
  return (
    <>
      <Rows data={data} view={view} today={today} nav={nav} />
      <DashboardHistory history={data.history} />
    </>
  )
}

function useFilterOptions(): { tags: ChoiceOption[]; methods: ChoiceOption[] } {
  const tags = useTags().data ?? []
  const methods = usePaymentMethods(false).data ?? []
  return {
    tags: tags.map((tag) => ({ value: tag.id, label: tag.name })),
    methods: methods.map((method) => ({ value: method.id, label: method.name })),
  }
}

function Header({
  data,
  view,
  today,
  nav,
}: {
  readonly data: PaymentMonthResponse | undefined
  readonly view: MonthView
  readonly today: string
  readonly nav: MonthNavigation
}): ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queue = data?.owed.queueCount ?? 0
  const meta =
    data === undefined
      ? null
      : t('payments.dashboard.todoCount', { count: queue + data.owed.awaitingCount })
  return (
    <PageHeader
      title={t('payments.dashboard.title')}
      meta={meta}
      add={{
        label: t('payments.dashboard.add'),
        onClick: () => {
          nav.show({ kind: 'add' })
        },
      }}
      action={
        queue === 0 ? undefined : (
          <Button
            variant="default"
            onClick={() => {
              void navigate({
                to: PaymentsRoutePath.SETTLE,
                search: carriedSearch(view, today) as never,
              })
            }}
          >
            {t('payments.dashboard.settle', { count: queue })}
          </Button>
        )
      }
    />
  )
}

function Panel({
  view,
  timeZone,
  nav,
}: {
  readonly view: MonthView
  readonly timeZone: string
  readonly nav: MonthNavigation
}): ReactElement | null {
  const close = (): void => {
    nav.show({ kind: 'none' })
  }
  if (view.adding) {
    return (
      <PaymentForm
        onClose={close}
        onSaved={(occurrence) => {
          nav.show({ kind: 'open', id: occurrence.id, edit: false })
        }}
        onDirtyChange={nav.setDirty}
      />
    )
  }
  if (view.open === null) {
    return null
  }
  return (
    <OccurrenceInspector
      key={view.open}
      occurrenceId={view.open}
      timeZone={timeZone}
      editing={nav.editing}
      onEditingChange={nav.setEditing}
      onDirtyChange={nav.setDirty}
      onClose={close}
    />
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
  const options = useFilterOptions()
  const query = usePaymentDashboard(
    { month: view.month ?? undefined, filters: view.filters },
    today,
  )
  const month = shownMonth(view, today)
  const firstRun =
    query.data !== undefined && isFirstRun(query.data, hasPaymentFilters(view.filters))
  const panelOpen = view.adding || view.open !== null
  return (
    <div className={inspectorStyles.layout} data-editor-open={panelOpen ? true : undefined}>
      <div className={inspectorStyles.content}>
        <Stack gap="md">
          <Header data={query.data} view={view} today={today} nav={nav} />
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
          {query.data !== undefined ? (
            <Content data={query.data} view={view} today={today} nav={nav} />
          ) : query.isError ? (
            <Failure
              onRetry={() => {
                void query.refetch()
              }}
            />
          ) : (
            <Loading />
          )}
        </Stack>
      </div>
      {panelOpen ? (
        <div className={inspectorStyles.panel}>
          <Panel view={view} timeZone={timeZone} nav={nav} />
        </div>
      ) : null}
      {nav.asking ? <DiscardChangesDialog onCancel={nav.cancel} onDiscard={nav.confirm} /> : null}
    </div>
  )
}
