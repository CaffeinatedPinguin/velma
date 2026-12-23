import { Alert, Button, Skeleton, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { usePaymentService } from './api/services.queries'
import { ServiceDetails } from './ServiceDetails'
import { ServiceForm } from './ServiceForm'
import { ServiceTargetKind } from './model'
import type { ServiceTarget } from './model'
import type { ServiceNavigation } from './useServiceNavigation'

interface InspectorProps {
  readonly target: ServiceTarget
  readonly timeZone: string
  readonly nav: ServiceNavigation
}

interface LoadedProps {
  readonly id: string
  readonly nav: ServiceNavigation
  readonly children: (service: PaymentServiceResponse) => ReactElement
}

function LoadFailure({
  error,
  onRetry,
  onClose,
}: {
  readonly error: Error
  readonly onRetry: () => void
  readonly onClose: () => void
}): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm" p="md">
      {isNotFoundException(error) ? (
        <Text size="sm">{t('payments.services.notFound')}</Text>
      ) : (
        <Alert color="red" role="alert" title={t('payments.services.loadOneError')}>
          <Button variant="default" onClick={onRetry}>
            {t('payments.services.retry')}
          </Button>
        </Alert>
      )}
      <Button variant="default" onClick={onClose}>
        {t('payments.services.backToList')}
      </Button>
    </Stack>
  )
}

/** Loads the addressed service: loading, not found and error states, then its screen. */
function LoadedService({ id, nav, children }: LoadedProps): ReactElement {
  const service = usePaymentService(id)

  if (service.data !== undefined) {
    return children(service.data)
  }

  if (service.isError) {
    return (
      <LoadFailure
        error={service.error}
        onClose={() => {
          nav.go({ kind: ServiceTargetKind.NONE })
        }}
        onRetry={() => {
          void service.refetch()
        }}
      />
    )
  }

  return (
    <Stack gap="sm" p="md" aria-busy="true">
      <Skeleton height="1.5rem" width="60%" />
      <Skeleton height="5rem" />
    </Stack>
  )
}

/** The panel on the right: a new service, the details of one, or its form. */
export function ServiceInspector({ target, timeZone, nav }: InspectorProps): ReactElement {
  switch (target.kind) {
    case ServiceTargetKind.NEW:
      return <ServiceForm key="new" service={null} timeZone={timeZone} nav={nav} />
    case ServiceTargetKind.DETAIL:
      return (
        <LoadedService key={target.id} id={target.id} nav={nav}>
          {(service) => <ServiceDetails service={service} timeZone={timeZone} nav={nav} />}
        </LoadedService>
      )
    case ServiceTargetKind.EDIT:
      return (
        <LoadedService key={`edit-${target.id}`} id={target.id} nav={nav}>
          {(service) => <ServiceForm service={service} timeZone={timeZone} nav={nav} />}
        </LoadedService>
      )
    case ServiceTargetKind.NONE:
      return <></>
  }
}
