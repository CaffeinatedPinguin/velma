import { useReducer, useState } from 'react'
import { QueueActionType, queueReducer, startQueue } from './queueModel'
import type { GoneDetails, OutcomeKind, QueueAction, QueueItem, QueueState } from './queueModel'

type Finished =
  typeof OutcomeKind.SETTLED | typeof OutcomeKind.SKIPPED | typeof OutcomeKind.REMINDED

export interface PaidAmount {
  readonly amount: number
  readonly currency: string
}

export interface SettleSession {
  readonly state: QueueState
  /** True while the person is asked whether to drop what was typed in the step. */
  readonly asking: boolean
  readonly setDirty: (dirty: boolean) => void
  /** Runs a way out of the step; over typed data it asks once first. */
  readonly leave: (run: () => void) => void
  readonly cancel: () => void
  readonly confirm: () => void
  readonly jump: (id: string) => void
  readonly postpone: (id: string) => void
  readonly finish: (id: string, kind: Finished, paid?: PaidAmount) => void
  readonly gone: (id: string, details: GoneDetails) => void
  readonly advance: () => void
}

interface LeaveGuard {
  readonly asking: boolean
  readonly setDirty: (dirty: boolean) => void
  readonly leave: (run: () => void) => void
  readonly cancel: () => void
  readonly confirm: () => void
}

interface Pending {
  readonly run: () => void
}

/** Typed data in the step: a way out of it asks once, and a confirmed one clears the flag. */
function useLeaveGuard(): LeaveGuard {
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)

  return {
    asking: pending !== null,
    setDirty,
    leave: (run) => {
      if (dirty) {
        setPending({
          run: () => {
            setDirty(false)
            run()
          },
        })
      } else {
        run()
      }
    },
    cancel: () => {
      setPending(null)
    },
    confirm: () => {
      pending?.run()
      setPending(null)
    },
  }
}

/**
 * The queue of one session in component state: it starts from the rows of the
 * moment the session opened and changes only through the reducer, so a refetch of
 * the month never reorders it, repeats a step or brings a finished item back.
 */
export function useSettleSession(items: readonly QueueItem[]): SettleSession {
  const [state, dispatch] = useReducer(queueReducer, items, startQueue)
  const guard = useLeaveGuard()
  const act = (action: QueueAction, leavesStep: boolean): void => {
    if (leavesStep) {
      guard.setDirty(false)
    }

    dispatch(action)
  }

  return {
    ...guard,
    state,
    jump: (id) => {
      act({ type: QueueActionType.JUMP, id }, false)
    },
    postpone: (id) => {
      act({ type: QueueActionType.POSTPONE, id }, true)
    },
    finish: (id, kind, paid) => {
      const done = {
        type: QueueActionType.FINISH,
        id,
        kind,
        ...(paid === undefined ? {} : { paid }),
      }

      act(done, true)
    },
    gone: (id, details) => {
      act({ type: QueueActionType.GONE, id, details }, true)
    },
    advance: () => {
      act({ type: QueueActionType.ADVANCE }, false)
    },
  }
}
