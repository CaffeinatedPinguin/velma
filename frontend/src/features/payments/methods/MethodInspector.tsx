import { Alert, Button, Skeleton, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import { usePaymentMethod } from './api/methods.queries'
import { MethodEditor } from './MethodEditor'

interface MethodInspectorProps {
  readonly methodId: string
  readonly onClose: () => void
  readonly onDirtyChange: (dirty: boolean) => void
}

interface InspectorErrorProps {
  readonly error: Error
  readonly onRetry: () => void
  readonly onClose: () => void
}

function InspectorError({ error, onRetry, onClose }: InspectorErrorProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm" p="md">
      {isNotFoundException(error) ? (
        <Text size="sm">{t('payments.methods.editor.notFound')}</Text>
      ) : (
        <Alert color="red" title={t('payments.methods.editor.loadError')}>
          <Button variant="default" onClick={onRetry}>
            {t('payments.methods.retry')}
          </Button>
        </Alert>
      )}
      <Button variant="default" onClick={onClose}>
        {t('payments.methods.editor.close')}
      </Button>
    </Stack>
  )
}

/** Loads the open method, then shows its form. */
export function MethodInspector({
  methodId,
  onClose,
  onDirtyChange,
}: MethodInspectorProps): ReactElement {
  const method = usePaymentMethod(methodId)

  if (method.data !== undefined) {
    return <MethodEditor method={method.data} onClose={onClose} onDirtyChange={onDirtyChange} />
  }

  if (method.isError) {
    return (
      <InspectorError
        error={method.error}
        onClose={onClose}
        onRetry={() => {
          void method.refetch()
        }}
      />
    )
  }

  return (
    <Stack gap="sm" p="md">
      <Skeleton height="1.5rem" width="60%" />
      <Skeleton height="5rem" />
    </Stack>
  )
}
