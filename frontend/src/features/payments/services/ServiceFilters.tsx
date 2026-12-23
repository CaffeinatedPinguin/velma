import { MultiSelect } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { FIELD_STYLES } from './fieldStyles'
import { methodOptions, tagOptions } from './filters'
import type { ServiceFilters as Filters } from './filters'
import { SettleMode } from './model'
import type { PaymentServiceItemResponse } from '../../../shared/api/generated/types'
import styles from './services.module.css'

const SETTLE_MODES = [SettleMode.MANUAL, SettleMode.AUTO] as const

interface FiltersProps {
  readonly services: readonly PaymentServiceItemResponse[]
  readonly filters: Filters
  readonly onChange: (filters: Filters) => void
}

interface FilterProps {
  readonly label: string
  readonly options: readonly { readonly value: string; readonly label: string }[]
  readonly value: readonly string[]
  readonly onChange: (value: string[]) => void
}

function FilterSelect({ label, options, value, onChange }: FilterProps): ReactElement {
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

/** The tag, method and settlement filters above the table; they narrow the loaded services. */
export function ServiceFilters({ services, filters, onChange }: FiltersProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.filters} role="group" aria-label={t('payments.services.filters.label')}>
      <FilterSelect
        label={t('payments.services.filters.tags')}
        options={tagOptions(services)}
        value={filters.tagIds}
        onChange={(tagIds) => {
          onChange({ ...filters, tagIds })
        }}
      />
      <FilterSelect
        label={t('payments.services.filters.method')}
        options={methodOptions(services)}
        value={filters.methodIds}
        onChange={(methodIds) => {
          onChange({ ...filters, methodIds })
        }}
      />
      <FilterSelect
        label={t('payments.services.filters.settle')}
        options={SETTLE_MODES.map((mode) => ({
          value: mode,
          label: t(`payments.services.settle.${mode}`),
        }))}
        value={filters.settleModes}
        onChange={(values) => {
          onChange({ ...filters, settleModes: values.filter(isSettleMode) })
        }}
      />
    </div>
  )
}

function isSettleMode(value: string): value is SettleMode {
  return value === SettleMode.MANUAL || value === SettleMode.AUTO
}
