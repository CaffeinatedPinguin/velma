import { Alert, Button, Skeleton, Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentServiceItemResponse } from '../../../shared/api/generated/types'
import { EmptyState } from '../../../shared/ui'
import { usePaymentServices } from './api/services.queries'
import { ServiceListState } from './api/services.api'
import { PaymentFilters } from '../components/PaymentFilters'
import { filterServices, hasFilters, methodOptions, NO_FILTERS, tagOptions } from './filters'
import type { ServiceFilters as Filters } from './filters'
import { ServicesTable } from './ServicesTable'

const SKELETON_ROWS = 5

function LoadingRows(): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="xs" aria-busy="true" aria-label={t('payments.services.loading')}>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} height="2.75rem" />
      ))}
    </Stack>
  )
}

function LoadFailure({ onRetry }: { readonly onRetry: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" role="alert" title={t('payments.services.loadError')}>
      <Button variant="default" onClick={onRetry}>
        {t('payments.services.retry')}
      </Button>
    </Alert>
  )
}

interface EmptyProps {
  readonly state: ServiceListState
  readonly onAdd: () => void
}

function EmptyServices({ state, onAdd }: EmptyProps): ReactElement {
  const { t } = useTranslation()

  if (state === ServiceListState.ENDED) {
    return (
      <EmptyState
        title={t('payments.services.empty.endedTitle')}
        message={t('payments.services.empty.endedMessage')}
      />
    )
  }

  return (
    <EmptyState
      title={t('payments.services.empty.title')}
      message={t('payments.services.empty.message')}
    >
      <Button onClick={onAdd} style={{ alignSelf: 'center' }}>
        {t('payments.services.add')}
      </Button>
    </EmptyState>
  )
}

interface ListProps {
  readonly state: ServiceListState
  readonly today: string
  readonly selectedId: string | null
  readonly filters: Filters
  readonly onFilters: (filters: Filters) => void
  readonly onOpen: (service: PaymentServiceItemResponse) => void
  readonly onAdd: () => void
}

interface LoadedProps extends ListProps {
  readonly services: readonly PaymentServiceItemResponse[]
}

function LoadedServices({ services, filters, onFilters, ...rest }: LoadedProps): ReactElement {
  const { t } = useTranslation()
  const shown = filterServices(services, filters)

  return (
    <Stack gap="md">
      <PaymentFilters
        tagOptions={tagOptions(services)}
        methodOptions={methodOptions(services)}
        filters={filters}
        onChange={onFilters}
      />
      {shown.length === 0 ? (
        <EmptyState
          title={t('payments.services.empty.noMatchTitle')}
          message={t('payments.services.empty.noMatchMessage')}
        >
          <Button
            variant="default"
            style={{ alignSelf: 'center' }}
            onClick={() => {
              onFilters(NO_FILTERS)
            }}
          >
            {t('payments.services.empty.clearFilters')}
          </Button>
        </EmptyState>
      ) : (
        <ServicesTable
          services={shown}
          today={rest.today}
          selectedId={rest.selectedId}
          onOpen={rest.onOpen}
        />
      )}
    </Stack>
  )
}

/** The services of one state: loading, error, empty, or the filters and the table. */
export function ServicesList(props: ListProps): ReactElement {
  const query = usePaymentServices(props.state)

  if (query.isPending) {
    return <LoadingRows />
  }

  if (query.isError) {
    return (
      <LoadFailure
        onRetry={() => {
          void query.refetch()
        }}
      />
    )
  }

  if (query.data.length === 0 && !hasFilters(props.filters)) {
    return <EmptyServices state={props.state} onAdd={props.onAdd} />
  }

  return <LoadedServices {...props} services={query.data} />
}
