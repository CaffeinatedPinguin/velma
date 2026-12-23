import { MultiSelect, Select } from '@mantine/core'
import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SettleMode } from '../../../shared/api/generated/enums'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import type { ChoiceOption, PaymentFilterValue } from './paymentFilters'
import styles from './paymentFilters.module.css'

const FIELD_STYLES = { input: { minHeight: TOUCH_TARGET_REM } }
const SETTLE_MODES = [SettleMode.MANUAL, SettleMode.AUTO] as const

interface PaymentFiltersProps {
  readonly tagOptions: readonly ChoiceOption[]
  readonly methodOptions: readonly ChoiceOption[]
  readonly filters: PaymentFilterValue
  readonly onChange: (filters: PaymentFilterValue) => void
  /** The month and the statistics ask the server with one method and one mode; the lists take several. */
  readonly single?: boolean
}

interface FilterProps {
  readonly label: string
  readonly options: readonly ChoiceOption[]
  readonly value: readonly string[]
  readonly single: boolean
  readonly onChange: (value: string[]) => void
}

function FilterSelect({ label, options, value, single, onChange }: FilterProps): ReactElement {
  if (single) {
    return (
      <Select
        className={styles.filter}
        aria-label={label}
        placeholder={label}
        data={[...options]}
        value={value[0] ?? null}
        styles={FIELD_STYLES}
        clearable
        onChange={(next) => {
          onChange(next === null ? [] : [next])
        }}
      />
    )
  }

  return (
    <MultiSelect
      className={styles.filter}
      aria-label={label}
      placeholder={label}
      data={[...options]}
      value={[...value]}
      styles={FIELD_STYLES}
      clearable
      onChange={onChange}
    />
  )
}

function isSettleMode(value: string): value is SettleMode {
  return value === SettleMode.MANUAL || value === SettleMode.AUTO
}

function settleOptions(t: TFunction): ChoiceOption[] {
  return SETTLE_MODES.map((mode) => ({ value: mode, label: t(`payments.services.settle.${mode}`) }))
}

/**
 * The tag, method and settlement filters of the services, the month and the
 * statistics: one component, so the three screens filter the same way.
 */
export function PaymentFilters({
  tagOptions,
  methodOptions,
  filters,
  onChange,
  single = false,
}: PaymentFiltersProps): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.filters} role="group" aria-label={t('payments.services.filters.label')}>
      <FilterSelect
        label={t('payments.services.filters.tags')}
        options={tagOptions}
        value={filters.tagIds}
        single={false}
        onChange={(tagIds) => {
          onChange({ ...filters, tagIds })
        }}
      />
      <FilterSelect
        label={t('payments.services.filters.method')}
        options={methodOptions}
        value={filters.methodIds}
        single={single}
        onChange={(methodIds) => {
          onChange({ ...filters, methodIds })
        }}
      />
      <FilterSelect
        label={t('payments.services.filters.settle')}
        options={settleOptions(t)}
        value={filters.settleModes}
        single={single}
        onChange={(values) => {
          onChange({ ...filters, settleModes: values.filter(isSettleMode) })
        }}
      />
    </div>
  )
}
