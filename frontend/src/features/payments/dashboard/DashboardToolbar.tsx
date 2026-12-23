import { Button } from '@mantine/core'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, TooltipActionIcon, TOUCH_TARGET_REM } from '../../../shared/ui'
import { PaymentFilters } from '../components/PaymentFilters'
import type { ChoiceOption } from '../components/paymentFilters'
import { addMonths, monthTitle } from '../format/months'
import { MonthScope } from './monthSearch'
import type { MonthView } from './monthSearch'
import styles from './dashboard.module.css'

interface ToolbarProps {
  readonly view: MonthView
  readonly month: string
  readonly isCurrent: boolean
  readonly tagOptions: readonly ChoiceOption[]
  readonly methodOptions: readonly ChoiceOption[]
  readonly onChange: (view: MonthView) => void
}

/** The month, the scope and the filters; all of them live in the address. */
export function DashboardToolbar({
  view,
  month,
  isCurrent,
  tagOptions,
  methodOptions,
  onChange,
}: ToolbarProps): ReactElement {
  const { t, i18n } = useTranslation()
  const move = (count: number): void => {
    onChange({ ...view, month: addMonths(month, count) })
  }
  return (
    <div className={styles.toolbar}>
      <div
        className={styles.monthNav}
        role="group"
        aria-label={t('payments.dashboard.toolbar.month')}
      >
        <TooltipActionIcon
          variant="subtle"
          color="gray"
          size={TOUCH_TARGET_REM}
          label={t('payments.dashboard.toolbar.previous')}
          onClick={() => {
            move(-1)
          }}
        >
          <IconChevronLeft size="1.25rem" aria-hidden />
        </TooltipActionIcon>
        <span className={styles.monthName} aria-live="polite">
          {monthTitle(month, i18n.language)}
        </span>
        <TooltipActionIcon
          variant="subtle"
          color="gray"
          size={TOUCH_TARGET_REM}
          label={t('payments.dashboard.toolbar.next')}
          onClick={() => {
            move(1)
          }}
        >
          <IconChevronRight size="1.25rem" aria-hidden />
        </TooltipActionIcon>
        {isCurrent ? null : (
          <Button
            variant="subtle"
            color="gray"
            onClick={() => {
              onChange({ ...view, month: null })
            }}
          >
            {t('payments.dashboard.toolbar.current')}
          </Button>
        )}
      </div>
      <ChoiceSegmentedControl<MonthScope>
        label={t('payments.dashboard.toolbar.scope')}
        value={view.scope}
        options={[
          { value: MonthScope.TODO, label: t('payments.dashboard.toolbar.todo') },
          { value: MonthScope.ALL, label: t('payments.dashboard.toolbar.all') },
        ]}
        onChange={(scope) => {
          onChange({ ...view, scope })
        }}
      />
      <PaymentFilters
        single
        tagOptions={tagOptions}
        methodOptions={methodOptions}
        filters={view.filters}
        onChange={(filters) => {
          onChange({ ...view, filters })
        }}
      />
    </div>
  )
}
