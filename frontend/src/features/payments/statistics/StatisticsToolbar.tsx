import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { StepButton } from '../components/StepButton'
import { PaymentFilters } from '../components/PaymentFilters'
import type { ChoiceOption, PaymentFilterValue } from '../components/paymentFilters'
import dashboardStyles from '../dashboard/dashboard.module.css'
import { addMonths, monthRange } from '../format/months'

/** The months of one window. */
export const WINDOW_MONTHS = 6

interface ToolbarProps {
  readonly first: string
  readonly isLatest: boolean
  readonly filters: PaymentFilterValue
  readonly tagOptions: readonly ChoiceOption[]
  readonly methodOptions: readonly ChoiceOption[]
  readonly onMove: (count: number) => void
  readonly onFilters: (filters: PaymentFilterValue) => void
}

function WindowNav({
  first,
  isLatest,
  onMove,
}: Pick<ToolbarProps, 'first' | 'isLatest' | 'onMove'>): ReactElement {
  const { t, i18n } = useTranslation()
  const wide = `${dashboardStyles.monthName ?? ''} ${dashboardStyles.wide ?? ''}`

  return (
    <div
      className={dashboardStyles.monthNav}
      role="group"
      aria-label={t('payments.statistics.window')}
    >
      <StepButton
        label={t('payments.statistics.earlier')}
        icon={<IconChevronLeft size="1.25rem" aria-hidden />}
        onClick={() => {
          onMove(-WINDOW_MONTHS)
        }}
      />
      <span className={wide} aria-live="polite">
        {monthRange(first, addMonths(first, WINDOW_MONTHS - 1), i18n.language)}
      </span>
      <StepButton
        label={t('payments.statistics.later')}
        icon={<IconChevronRight size="1.25rem" aria-hidden />}
        disabled={isLatest}
        onClick={() => {
          onMove(WINDOW_MONTHS)
        }}
      />
    </div>
  )
}

/** The window of six months and the filters; both live in the address. */
export function StatisticsToolbar(props: ToolbarProps): ReactElement {
  return (
    <div className={dashboardStyles.toolbar}>
      <WindowNav first={props.first} isLatest={props.isLatest} onMove={props.onMove} />
      <PaymentFilters
        single
        tagOptions={props.tagOptions}
        methodOptions={props.methodOptions}
        filters={props.filters}
        onChange={props.onFilters}
      />
    </div>
  )
}
