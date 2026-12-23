import { Button } from '@mantine/core'
import { useNavigate } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMonthResponse } from '../../../shared/api/generated/types'
import { PageHeader } from '../../../shared/ui'
import { PaymentsRoutePath } from '../model'
import { carriedSearch } from './monthSearch'
import type { MonthView } from './monthSearch'
import type { MonthNavigation } from './useMonthNavigation'

interface HeaderProps {
  readonly data: PaymentMonthResponse | undefined
  readonly view: MonthView
  readonly today: string
  readonly nav: MonthNavigation
}

function SettleButton({
  queue,
  view,
  today,
}: Pick<HeaderProps, 'view' | 'today'> & { readonly queue: number }): ReactElement | null {
  const { t } = useTranslation()
  const navigate = useNavigate()
  if (queue === 0) {
    return null
  }
  return (
    <Button
      variant="default"
      onClick={() => {
        // The settle session reads the same month and filters from its address.
        void navigate({ to: PaymentsRoutePath.SETTLE, search: carriedSearch(view, today) as never })
      }}
    >
      {t('payments.dashboard.settle', { count: queue })}
    </Button>
  )
}

/** The title with the count to handle, "Dodaj płatność" and the settle session (shown only with a queue). */
export function DashboardHeader({ data, view, today, nav }: HeaderProps): ReactElement {
  const { t } = useTranslation()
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
      action={<SettleButton queue={queue} view={view} today={today} />}
    />
  )
}
