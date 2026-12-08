import { SegmentedControl } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { TOUCH_TARGET_REM } from './tokens'

export interface ChoiceOption<Value extends string> {
  readonly value: Value
  readonly label: ReactNode
}

interface ChoiceSegmentedControlProps<Value extends string> {
  readonly label: string
  readonly value: Value
  readonly options: readonly ChoiceOption<Value>[]
  readonly disabled?: boolean | undefined
  readonly fullWidth?: boolean | undefined
  readonly onChange: (value: Value) => void
}

// A native radio group (arrow keys included); on touch each segment label is a 44 px target.
export function ChoiceSegmentedControl<Value extends string>({
  label,
  value,
  options,
  disabled,
  fullWidth,
  onChange,
}: ChoiceSegmentedControlProps<Value>): ReactElement {
  return (
    <SegmentedControl<Value>
      aria-label={label}
      data={options}
      value={value}
      disabled={disabled === true}
      fullWidth={fullWidth === true}
      onChange={onChange}
      styles={{
        label: {
          minHeight: TOUCH_TARGET_REM,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        },
      }}
    />
  )
}
