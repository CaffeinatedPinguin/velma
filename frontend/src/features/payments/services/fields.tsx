import { TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { FIELD_STYLES } from './fieldStyles'

interface DateFieldProps {
  readonly label: string
  /** `YYYY-MM-DD`, or empty. */
  readonly value: string
  readonly error?: string | undefined
  readonly description?: string | undefined
  readonly onChange: (value: string) => void
  readonly onBlur?: (() => void) | undefined
}

/** A date the person picks; the browser's own date control gives the value as `YYYY-MM-DD`. */
export function DateField({
  label,
  value,
  error,
  description,
  onChange,
  onBlur,
}: DateFieldProps): ReactElement {
  return (
    <TextInput
      type="date"
      label={label}
      description={description}
      value={value}
      error={error}
      styles={FIELD_STYLES}
      onChange={(event) => {
        onChange(event.currentTarget.value)
      }}
      onBlur={onBlur}
    />
  )
}
