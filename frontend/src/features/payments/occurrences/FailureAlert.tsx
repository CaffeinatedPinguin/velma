import { Alert } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { FailureKind } from './failures'
import type { Failure } from './failures'

const SETTLE_KEYS: Readonly<Record<FailureKind, string>> = {
  [FailureKind.ALREADY_SETTLED]: 'failed',
  [FailureKind.SINGLE_USE_SPENT]: 'singleUseSpent',
  [FailureKind.CHANGED]: 'changed',
  [FailureKind.MISSING]: 'missing',
  [FailureKind.FIELD]: 'failed',
  [FailureKind.FAILED]: 'failed',
}

/** What the settle form says about a conflict or a failed request; the draft stays. */
export function SettleFailureAlert({ failure }: { readonly failure: Failure }): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" role="alert">
      {t(`payments.occurrences.settle.conflict.${SETTLE_KEYS[failure.kind]}`)}
    </Alert>
  )
}
