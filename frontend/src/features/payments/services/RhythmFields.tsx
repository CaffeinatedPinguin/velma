import { Select, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl } from '../../../shared/ui'
import { FIELD_STYLES } from './fieldStyles'
import { ScheduleUnit, ScheduleVariant } from './model'
import styles from './services.module.css'

const UNITS = [
  ScheduleUnit.DAYS,
  ScheduleUnit.WEEKS,
  ScheduleUnit.MONTHS,
  ScheduleUnit.YEARS,
] as const
const VARIANTS = [ScheduleVariant.FIXED_DAY, ScheduleVariant.UNTIL_INVOICE] as const
const INTERVAL_MAX_LENGTH = 4

export interface Rhythm {
  readonly interval: string
  readonly unit: ScheduleUnit
  readonly variant: ScheduleVariant
}

interface RhythmFieldsProps {
  readonly rhythm: Rhythm
  readonly intervalError?: string | undefined
  readonly onChange: (patch: Partial<Rhythm>) => void
  readonly onIntervalBlur?: (() => void) | undefined
}

function isUnit(value: string | null): value is ScheduleUnit {
  return UNITS.some((unit) => unit === value)
}

function IntervalField({
  rhythm,
  intervalError,
  onChange,
  onIntervalBlur,
}: RhythmFieldsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <TextInput
      label={t('payments.services.field.interval')}
      value={rhythm.interval}
      inputMode="numeric"
      autoComplete="off"
      maxLength={INTERVAL_MAX_LENGTH}
      error={intervalError}
      styles={FIELD_STYLES}
      onChange={(event) => {
        onChange({ interval: event.currentTarget.value.replace(/\D/g, '') })
      }}
      onBlur={onIntervalBlur}
    />
  )
}

function UnitField({
  rhythm,
  onChange,
}: Pick<RhythmFieldsProps, 'rhythm' | 'onChange'>): ReactElement {
  const { t } = useTranslation()

  return (
    <Select
      label={t('payments.services.field.unit')}
      value={rhythm.unit}
      allowDeselect={false}
      data={UNITS.map((unit) => ({ value: unit, label: t(`payments.services.unit.${unit}`) }))}
      styles={FIELD_STYLES}
      onChange={(unit) => {
        if (isUnit(unit)) {
          onChange({ unit })
        }
      }}
    />
  )
}

/** "Co", the unit and the variant: the rhythm fields of a new service and of a schedule change. */
export function RhythmFields(props: RhythmFieldsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <div className={styles.fieldGrid}>
        <IntervalField {...props} />
        <UnitField rhythm={props.rhythm} onChange={props.onChange} />
      </div>
      <ChoiceSegmentedControl<ScheduleVariant>
        label={t('payments.services.field.variant')}
        value={props.rhythm.variant}
        fullWidth
        options={VARIANTS.map((variant) => ({
          value: variant,
          label: t(`payments.services.variant.${variant}`),
        }))}
        onChange={(variant) => {
          props.onChange({ variant })
        }}
      />
    </>
  )
}
