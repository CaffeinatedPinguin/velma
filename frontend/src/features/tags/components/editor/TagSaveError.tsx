import { Alert, Button, Group, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'

interface TagSaveErrorProps {
  readonly message: string
  readonly onRetry: () => void
}

export function TagSaveError({ message, onRetry }: TagSaveErrorProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red">
      <Group justify="space-between" gap="sm">
        <Text size="sm">{message}</Text>
        <Button variant="default" onClick={onRetry}>
          {t('tags.retry')}
        </Button>
      </Group>
    </Alert>
  )
}
