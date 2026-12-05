import { Text } from '@mantine/core'
import type { ReactElement } from 'react'

interface FieldErrorProps {
  readonly message: string
}

// The one error line for a form field: the semantic danger token (not a palette
// colour) and a live role, so a screen reader announces it (ADR 0009).
export function FieldError({ message }: FieldErrorProps): ReactElement {
  return (
    <Text size="sm" c="var(--app-color-danger)" role="alert">
      {message}
    </Text>
  )
}
