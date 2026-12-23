import { Alert, Button, Skeleton, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import { useOccurrence } from './api/occurrences.queries'
import { OccurrencePanel } from './OccurrencePanel'

export interface OccurrenceInspectorProps {
  readonly occurrenceId: string
  /** The IANA zone of the person: "today", the due days and the paid day are counted in it. */
  readonly timeZone: string
  readonly onClose: () => void
  /** Called after a one-off payment was deleted; defaults to `onClose`. */
  readonly onDeleted?: (() => void) | undefined
  /** Whether the correction form is open; leave it out and the panel keeps it itself. */
  readonly editing?: boolean | undefined
  readonly onEditingChange?: ((editing: boolean) => void) | undefined
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
}

function NotFound({ onClose }: { readonly onClose: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm" p="md" align="flex-start">
      <Text fw={600}>{t('payments.occurrences.notFound.title')}</Text>
      <Button variant="default" onClick={onClose}>
        {t('payments.occurrences.notFound.back')}
      </Button>
    </Stack>
  )
}

function LoadFailed(props: {
  readonly onRetry: () => void
  readonly onClose: () => void
}): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm" p="md">
      <Alert color="red" role="alert" title={t('payments.occurrences.loadError')}>
        <Button variant="default" onClick={props.onRetry}>
          {t('payments.occurrences.retry')}
        </Button>
      </Alert>
      <Button variant="default" onClick={props.onClose}>
        {t('payments.occurrences.actions.close')}
      </Button>
    </Stack>
  )
}

function Loading(): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm" p="md" aria-busy="true" aria-label={t('payments.occurrences.loading')}>
      <Skeleton height="1.5rem" width="60%" />
      <Skeleton height="3rem" />
      <Skeleton height="6rem" />
    </Stack>
  )
}

/**
 * The details of one occurrence as an inspector panel: the amount and the days,
 * the transfer data, the details, the settle dialog, the correction form and the
 * menu. The month view and the service history put it beside their list inside
 * `<div className={inspectorStyles.panel}>`; the own screen uses the same panel.
 */
export function OccurrenceInspector(props: OccurrenceInspectorProps): ReactElement {
  const query = useOccurrence(props.occurrenceId)

  if (query.data !== undefined) {
    return <OccurrencePanel {...props} occurrence={query.data} />
  }

  if (query.isError) {
    return isNotFoundException(query.error) ? (
      <NotFound onClose={props.onClose} />
    ) : (
      <LoadFailed
        onClose={props.onClose}
        onRetry={() => {
          void query.refetch()
        }}
      />
    )
  }

  return <Loading />
}
