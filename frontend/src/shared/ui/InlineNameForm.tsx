import { Button, TextInput } from '@mantine/core'
import type { ReactElement, SyntheticEvent } from 'react'

interface InlineNameFormProps {
  /** The accessible name of the field; the placeholder is the short visible one. */
  readonly label: string
  readonly placeholder: string
  readonly value: string
  readonly maxLength: number
  readonly error: string | undefined
  readonly action: {
    readonly label: string
    readonly loading: boolean
    readonly disabled?: boolean
  }
  readonly onChange: (value: string) => void
  readonly onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void
}

/** A one-field form: the name and its action share a line; the dialog closes it. */
export function InlineNameForm(props: InlineNameFormProps): ReactElement {
  const count = `${String(Array.from(props.value).length)}/${String(props.maxLength)}`

  return (
    <form className="app-inline-form" onSubmit={props.onSubmit}>
      <TextInput
        className="app-inline-field"
        aria-label={props.label}
        placeholder={props.placeholder}
        value={props.value}
        error={props.error}
        autoComplete="off"
        data-autofocus
        rightSection={<span className="app-inline-count">{count}</span>}
        rightSectionWidth="4rem"
        onChange={(event) => {
          props.onChange(event.currentTarget.value)
        }}
      />
      <Button
        type="submit"
        loading={props.action.loading}
        disabled={props.action.disabled === true}
      >
        {props.action.label}
      </Button>
    </form>
  )
}
