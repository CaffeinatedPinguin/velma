import { Textarea, TextInput } from '@mantine/core'
import type { ReactElement } from 'react'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import type { FieldBinding } from './binder'
import { currencyInput } from './formRules'

const FIELD_STYLES = { input: { minHeight: TOUCH_TARGET_REM } }
const CURRENCY_LENGTH = 3
const NOTE_ROWS = 4

interface TextFieldProps {
  readonly label: string
  readonly binding: FieldBinding
  readonly description?: string | undefined
}

/** A money amount typed as text: a comma or a dot, two decimals, empty means unknown. */
export function AmountField({ label, description, binding }: TextFieldProps): ReactElement {
  return (
    <TextInput
      label={label}
      description={description}
      value={binding.value}
      inputMode="decimal"
      autoComplete="off"
      error={binding.error}
      styles={FIELD_STYLES}
      onChange={(event) => {
        binding.onChange(event.currentTarget.value)
      }}
      onBlur={binding.onBlur}
    />
  )
}

/** The currency code: three capital letters. */
export function CurrencyField({ label, description, binding }: TextFieldProps): ReactElement {
  return (
    <TextInput
      label={label}
      description={description}
      value={binding.value}
      maxLength={CURRENCY_LENGTH}
      autoComplete="off"
      error={binding.error}
      styles={FIELD_STYLES}
      onChange={(event) => {
        binding.onChange(currencyInput(event.currentTarget.value))
      }}
      onBlur={binding.onBlur}
    />
  )
}

interface DateFieldProps extends TextFieldProps {
  readonly max?: string | undefined
}

/** A calendar day, `YYYY-MM-DD`; the browser draws the picker (native on a phone). */
export function DateField({ label, description, max, binding }: DateFieldProps): ReactElement {
  return (
    <TextInput
      type="date"
      label={label}
      description={description}
      value={binding.value}
      max={max}
      error={binding.error}
      styles={FIELD_STYLES}
      onChange={(event) => {
        binding.onChange(event.currentTarget.value)
      }}
      onBlur={binding.onBlur}
    />
  )
}

interface NoteFieldProps extends TextFieldProps {
  readonly maxLength: number
}

export function NoteField({ label, maxLength, binding }: NoteFieldProps): ReactElement {
  return (
    <Textarea
      label={label}
      value={binding.value}
      autosize
      minRows={1}
      maxRows={NOTE_ROWS}
      maxLength={maxLength}
      error={binding.error}
      onChange={(event) => {
        binding.onChange(event.currentTarget.value)
      }}
    />
  )
}
