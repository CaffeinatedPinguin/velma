import { Alert, Button, Group, Text } from '@mantine/core'
import type { ReactElement } from 'react'

interface TaskListRetryAlertProps {
  readonly message: string
  readonly retryLabel: string
  readonly pending: boolean
  readonly onRetry: () => void
}

// Above the card, so the last saved state stays visible under the message
// (spec 5, round 4). The order and the archive failures share this one shape.
export function TaskListRetryAlert({
  message,
  retryLabel,
  pending,
  onRetry,
}: TaskListRetryAlertProps): ReactElement {
  return (
    <Alert color="red">
      <Group justify="space-between" gap="sm">
        <Text size="sm">{message}</Text>
        <Button variant="default" loading={pending} onClick={onRetry}>
          {retryLabel}
        </Button>
      </Group>
    </Alert>
  )
}
