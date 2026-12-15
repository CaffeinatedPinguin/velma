import { Group, Text } from '@mantine/core'
import { IconAlertTriangle } from '@tabler/icons-react'
import type { ReactElement } from 'react'

/** Why a field cannot be used now: information, not a validation error. */
export function FieldWarning({ message }: { readonly message: string }): ReactElement {
  return (
    <Group gap="xs" wrap="nowrap" align="flex-start" c="var(--app-color-warning-text)">
      <IconAlertTriangle size="1rem" style={{ flex: 'none' }} aria-hidden />
      <Text size="xs">{message}</Text>
    </Group>
  )
}
