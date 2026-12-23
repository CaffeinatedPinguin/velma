import { describe, expect, it } from 'vitest'
import { PaymentStatus } from '../../../shared/api/generated/enums'
import { occurrence } from '../../../test/paymentOccurrencesApi'
import {
  GoneReason,
  goneDetailsOf,
  isComplete,
  neighbourOf,
  OutcomeKind,
  positionOf,
  qualifies,
  queueReducer,
  QueueActionType,
  segmentsOf,
  SegmentState,
  startQueue,
  summaryOf,
} from './queueModel'
import type { QueueAction, QueueItem, QueueState } from './queueModel'

function item(id: string, amount: number | null = 10, currency: string | null = 'PLN'): QueueItem {
  return { id, title: id, amount, currency, dueDate: '2027-01-02', overdue: false, dueInDays: 3 }
}

function run(state: QueueState, ...actions: QueueAction[]): QueueState {
  return actions.reduce(queueReducer, state)
}

const finish = (id: string): QueueAction => ({
  type: QueueActionType.FINISH,
  id,
  kind: OutcomeKind.SKIPPED,
})
const GONE_DETAILS = {
  reason: GoneReason.PAID,
  amount: 5,
  currency: 'PLN',
  paidAt: null,
  methodName: null,
}

function three(): QueueState {
  return startQueue([item('a'), item('b'), item('c')])
}

describe('starting', () => {
  it('shows the first item and keeps the order', () => {
    const state = three()

    expect(state.current).toBe('a')
    expect(state.remaining).toEqual(['a', 'b', 'c'])
    expect(positionOf(state)).toBe(1)
  })

  it('is complete at once for an empty queue', () => {
    expect(isComplete(startQueue([]))).toBe(true)
  })
})

describe('finishing a step', () => {
  it('moves on to the next one and counts it', () => {
    const state = run(three(), finish('a'))

    expect(state.current).toBe('b')
    expect(state.remaining).toEqual(['b', 'c'])
    expect(positionOf(state)).toBe(2)
  })

  it('ignores an item that is not open: no repeated step, no second count', () => {
    const once = run(three(), finish('a'))

    expect(run(once, finish('a'))).toBe(once)
    expect(once.done).toHaveLength(1)
  })

  it('keeps the step shown when another item finishes in the background', () => {
    const jumped = run(three(), { type: QueueActionType.JUMP, id: 'c' }, finish('a'))

    expect(jumped.current).toBe('c')
  })

  it('wraps to the first item after the last one, and ends when none is left', () => {
    const last = run(three(), { type: QueueActionType.JUMP, id: 'c' }, finish('c'))

    expect(last.current).toBe('a')
    expect(isComplete(run(last, finish('a'), finish('b')))).toBe(true)
  })

  it('records the paid amount of a settled item for the sums', () => {
    const state = run(three(), {
      type: QueueActionType.FINISH,
      id: 'a',
      kind: OutcomeKind.SETTLED,
      paid: { amount: 0, currency: 'EUR' },
    })

    expect(state.done[0]).toMatchObject({ amount: 0, currency: 'EUR' })
  })
})

describe('postponing and jumping', () => {
  it('moves the item to the end and shows the next one', () => {
    const state = run(three(), { type: QueueActionType.POSTPONE, id: 'a' })

    expect(state.remaining).toEqual(['b', 'c', 'a'])
    expect(state.current).toBe('b')
    expect(state.done).toHaveLength(0)
  })

  it('keeps the only item as the step', () => {
    const state = run(startQueue([item('a')]), { type: QueueActionType.POSTPONE, id: 'a' })

    expect(state.current).toBe('a')
    expect(state.remaining).toEqual(['a'])
  })

  it('brings a postponed item back after the others', () => {
    const state = run(
      three(),
      { type: QueueActionType.POSTPONE, id: 'a' },
      finish('b'),
      finish('c'),
    )

    expect(state.current).toBe('a')
  })

  it('opens any open item and ignores a finished one', () => {
    const state = run(three(), finish('a'), { type: QueueActionType.JUMP, id: 'c' })

    expect(state.current).toBe('c')
    expect(run(state, { type: QueueActionType.JUMP, id: 'a' })).toBe(state)
  })

  it('finds the neighbours in the queue order', () => {
    const state = run(three(), { type: QueueActionType.JUMP, id: 'b' })

    expect(neighbourOf(state, -1)).toBe('a')
    expect(neighbourOf(state, 1)).toBe('c')
    expect(neighbourOf(run(state, { type: QueueActionType.JUMP, id: 'a' }), -1)).toBeNull()
  })
})

describe('an item that no longer qualifies', () => {
  const gone: QueueAction = { type: QueueActionType.GONE, id: 'a', details: GONE_DETAILS }

  it('leaves the queue once, is shown as a notice, and counts as done', () => {
    const state = run(three(), gone)

    expect(state.remaining).toEqual(['b', 'c'])
    expect(state.notice).toMatchObject({ id: 'a', next: 'b' })
    expect(state.current).toBe('a')
    expect(state.done[0]?.kind).toBe(OutcomeKind.ELSEWHERE)
    expect(positionOf(state)).toBe(1)
  })

  it('does nothing the second time', () => {
    const once = run(three(), gone)

    expect(run(once, gone)).toBe(once)
  })

  it('shows the next step exactly once after the notice is read', () => {
    const state = run(three(), gone, { type: QueueActionType.ADVANCE })

    expect(state.current).toBe('b')
    expect(state.notice).toBeNull()
    expect(run(state, { type: QueueActionType.ADVANCE })).toBe(state)
  })

  it('ends with the notice read when it was the last item', () => {
    const state = run(startQueue([item('a')]), gone)

    expect(isComplete(state)).toBe(false)
    expect(isComplete(run(state, { type: QueueActionType.ADVANCE }))).toBe(true)
  })

  it('shows no notice when it was not the step shown', () => {
    const state = run(three(), { type: QueueActionType.JUMP, id: 'c' }, gone)

    expect(state.notice).toBeNull()
    expect(state.current).toBe('c')
  })
})

describe('the progress and the summary', () => {
  it('draws one segment per item the session started with', () => {
    const state = run(three(), finish('a'))

    expect(segmentsOf(state)).toEqual([SegmentState.DONE, SegmentState.NOW, SegmentState.PENDING])
  })

  it('sums known amounts per currency and leaves unknown ones out', () => {
    const state = run(
      startQueue([item('a', 10), item('b', null), item('c', 5, 'EUR')]),
      {
        type: QueueActionType.FINISH,
        id: 'a',
        kind: OutcomeKind.SETTLED,
        paid: { amount: 7, currency: 'PLN' },
      },
      { type: QueueActionType.FINISH, id: 'b', kind: OutcomeKind.SKIPPED },
      { type: QueueActionType.FINISH, id: 'c', kind: OutcomeKind.REMINDED },
    )
    const summary = summaryOf(state)

    expect(summary.settled.count).toBe(1)
    expect(summary.settled.totals.totals).toEqual([
      { currency: 'PLN', amount: '7.00', incomplete: false, unknownCount: 0 },
    ])
    expect(summary.skipped.count).toBe(1)
    expect(summary.reminded.totals.totals[0]?.currency).toBe('EUR')
  })
})

describe('qualifying for the queue', () => {
  const today = '2026-12-23'

  it('is an open payment due in this month or before', () => {
    expect(qualifies(occurrence({ dueDate: '2026-12-31' }), today)).toBe(true)
    expect(qualifies(occurrence({ dueDate: '2026-11-01' }), today)).toBe(true)
  })

  it('is not a payment moved to a later month, without a date, or settled', () => {
    expect(qualifies(occurrence({ dueDate: '2027-01-02' }), today)).toBe(false)
    expect(qualifies(occurrence({ dueDate: null }), today)).toBe(false)
    expect(qualifies(occurrence({ status: PaymentStatus.PAID_MANUAL }), today)).toBe(false)
  })

  it('names what a payment that left turned into', () => {
    const paid = occurrence({
      status: PaymentStatus.PAID_MANUAL,
      amount: 9,
      settledMethod: { id: 'm', name: 'Przelew', type: 'CASH', retired: false },
    })

    expect(goneDetailsOf(paid)).toMatchObject({ reason: GoneReason.PAID, methodName: 'Przelew' })
    expect(goneDetailsOf(occurrence({ dueDate: '2027-02-01' })).reason).toBe(GoneReason.MOVED)
  })
})
