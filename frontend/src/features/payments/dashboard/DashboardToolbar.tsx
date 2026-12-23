import { Button } from '@mantine/core'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl } from '../../../shared/ui'
import { StepButton } from '../components/StepButton'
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

type NavProps = Pick<ToolbarProps, 'view' | 'month' | 'isCurrent' | 'onChange'>

function CurrentButton({ view, onChange }: Pick<NavProps, 'view' | 'onChange'>): ReactElement {
  const { t } = useTranslation()

  return (
    <Button
      variant="subtle"
      color="gray"
      onClick={() => {
        onChange({ ...view, month: null })
      }}
    >
      {t('payments.dashboard.toolbar.current')}
    </Button>
  )
}

function MonthNav({ view, month, isCurrent, onChange }: NavProps): ReactElement {
  const { t, i18n } = useTranslation()
  const move = (count: number): void => {
    onChange({ ...view, month: addMonths(month, count) })
  }

  return (
    <div
      className={styles.monthNav}
      role="group"
      aria-label={t('payments.dashboard.toolbar.month')}
    >
      <StepButton
        label={t('payments.dashboard.toolbar.previous')}
        icon={<IconChevronLeft size="1.25rem" aria-hidden />}
        onClick={() => {
          move(-1)
        }}
      />
      <span className={styles.monthName} aria-live="polite">
        {monthTitle(month, i18n.language)}
      </span>
      <StepButton
        label={t('payments.dashboard.toolbar.next')}
        icon={<IconChevronRight size="1.25rem" aria-hidden />}
        onClick={() => {
          move(1)
        }}
      />
      {isCurrent ? null : <CurrentButton view={view} onChange={onChange} />}
    </div>
  )
}

/** The month, the scope and the filters; all of them live in the address. */
export function DashboardToolbar(props: ToolbarProps): ReactElement {
  const { t } = useTranslation()
  const { view, onChange } = props

  return (
    <div className={styles.toolbar}>
      <MonthNav {...props} />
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
        tagOptions={props.tagOptions}
        methodOptions={props.methodOptions}
        filters={view.filters}
        onChange={(filters) => {
          onChange({ ...view, filters })
        }}
      />
    </div>
  )
}
