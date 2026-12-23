import { Alert, Button, Skeleton, Stack } from '@mantine/core'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useOccurrence } from '../occurrences/api/occurrences.queries'
import { StepForm } from './StepForm'
import type { QueueItem } from './queueModel'
import type { SettleSession } from './useSettleSession'

interface SettleStepProps {
  readonly item: QueueItem
  readonly timeZone: string
  readonly session: SettleSession
}

function Loading(): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm" aria-busy="true" aria-label={t('payments.settle.stepLoading')}>
      <Skeleton height="1.5rem" width="40%" />
      <Skeleton height="3rem" />
      <Skeleton height="3rem" />
      <Skeleton height="3rem" />
    </Stack>
  )
}

function Failure(props: {
  readonly title: string
  readonly text?: string
  readonly action: string
  readonly onRetry: () => void
}): ReactElement {
  return (
    <Alert color="red" role="alert" title={props.title}>
      {props.text}
      <div>
        <Button variant="default" onClick={props.onRetry}>
          {props.action}
        </Button>
      </div>
    </Alert>
  )
}

/**
 * The step of one queue item: loads the payment, then shows its form. A network
 * failure while loading keeps the step and offers a retry; after a conflict the
 * step reloads the payment and shows its real state.
 */
export function SettleStep({ item, timeZone, session }: SettleStepProps): ReactElement {
  const { t } = useTranslation()
  const query = useOccurrence(item.id)
  const [conflict, setConflict] = useState(false)
  const retry = (): void => {
    void query.refetch()
  }

  if (conflict && query.isRefetchError) {
    return (
      <Failure
        title={t('payments.settle.conflict.title')}
        text={t('payments.settle.conflict.text')}
        action={t('payments.settle.conflict.reload')}
        onRetry={retry}
      />
    )
  }

  if (query.data === undefined) {
    return query.isError ? (
      <Failure
        title={t('payments.settle.stepLoadError')}
        action={t('payments.settle.retry')}
        onRetry={retry}
      />
    ) : (
      <Loading />
    )
  }

  return (
    <StepForm
      occurrence={query.data}
      timeZone={timeZone}
      session={session}
      onConflict={() => {
        setConflict(true)
      }}
    />
  )
}
