import { useState } from 'react'
import {
  useCancelReminder,
  useReopenOccurrence,
  useSettleOccurrence,
} from './api/occurrences.queries'
import { FailureKind, failureOf } from './failures'
import { SKIP_REQUEST } from './settleModel'
import type { PaymentOccurrence } from './state'

/** The message above the details after a menu action. */
export const Notice = { NONE: 'none', ALREADY_SETTLED: 'alreadySettled', FAILED: 'failed' } as const
export type Notice = (typeof Notice)[keyof typeof Notice]

export interface OccurrenceActions {
  readonly notice: Notice
  readonly busy: boolean
  readonly dismiss: () => void
  readonly skip: () => void
  readonly reopen: () => void
  readonly cancelReminder: () => void
  readonly alreadySettled: () => void
}

/**
 * Skip and reopen from the menu. "Already settled" (somebody or velma was first)
 * is a notice, not an error: the payments were refreshed and the details show the
 * actual state; nothing is sent again.
 */
export function useOccurrenceActions(occurrence: Pick<PaymentOccurrence, 'id'>): OccurrenceActions {
  const [notice, setNotice] = useState<Notice>(Notice.NONE)
  const settle = useSettleOccurrence()
  const reopen = useReopenOccurrence()
  const cancel = useCancelReminder()
  const onError = (error: unknown): void => {
    const settled = failureOf(error).kind === FailureKind.ALREADY_SETTLED

    setNotice(settled ? Notice.ALREADY_SETTLED : Notice.FAILED)
  }

  return {
    notice,
    busy: settle.isPending || reopen.isPending || cancel.isPending,
    dismiss: () => {
      setNotice(Notice.NONE)
    },
    skip: () => {
      setNotice(Notice.NONE)
      settle.mutate({ id: occurrence.id, request: SKIP_REQUEST }, { onError })
    },
    reopen: () => {
      setNotice(Notice.NONE)
      reopen.mutate(occurrence.id, { onError })
    },
    cancelReminder: () => {
      setNotice(Notice.NONE)
      cancel.mutate(occurrence.id, { onError })
    },
    alreadySettled: () => {
      setNotice(Notice.ALREADY_SETTLED)
    },
  }
}
