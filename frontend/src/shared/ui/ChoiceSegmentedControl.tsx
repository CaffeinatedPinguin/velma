import { SegmentedControl } from '@mantine/core'
import type { ReactElement } from 'react'
import { TOUCH_TARGET_REM } from './tokens'

export interface ChoiceOption<Value extends string> {
  readonly value: Value
  readonly label: string
}

interface ChoiceSegmentedControlProps<Value extends string> {
  readonly label: string
  readonly value: Value
  readonly options: readonly ChoiceOption<Value>[]
  readonly disabled?: boolean | undefined
  readonly onChange: (value: Value) => void
}

// A native radio group (arrow keys included) whose segments reach a 44 px touch target.
export function ChoiceSegmentedControl<Value extends string>({
  label,
  value,
  options,
  disabled,
  onChange,
}: ChoiceSegmentedControlProps<Value>): ReactElement {
  return (
    <SegmentedControl<Value>
      aria-label={label}
      data={options}
      value={value}
      disabled={disabled === true}
      onChange={onChange}
      styles={{
        root: { minHeight: TOUCH_TARGET_REM },
        label: {
          minHeight: `calc(${TOUCH_TARGET_REM} - 0.5rem)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        },
      }}
    />
  )
}
