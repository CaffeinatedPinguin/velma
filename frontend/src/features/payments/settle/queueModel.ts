import { PaymentStatus } from '../../../shared/api/generated/enums'
import type { PaymentMonthRowBody } from '../../../shared/api/generated/types'
import { monthOfDate } from '../format/months'
import { sumByCurrency } from '../format/money'
import type { MoneyTotals } from '../format/money'
import type { PaymentOccurrence } from '../occurrences/state'
import { isSet } from '../occurrences/util'

/** What the queue keeps of a payment: the snapshot taken when the session started. */
export interface QueueItem {
  readonly id: string
  readonly title: string
  readonly amount: number | null
  readonly currency: string | null
  readonly dueDate: string | null
  readonly overdue: boolean
  readonly dueInDays: number | null
}

/** How an item left the queue. */
export const OutcomeKind = {
  SETTLED: 'settled',
  SKIPPED: 'skipped',
  REMINDED: 'reminded',
  /** Settled, skipped or moved by something else while the session was open. */
  ELSEWHERE: 'elsewhere',
} as const
export type OutcomeKind = (typeof OutcomeKind)[keyof typeof OutcomeKind]

/** What a payment that no longer qualifies turned into. */
export const GoneReason = {
  PAID: 'paid',
  AUTO_SETTLED: 'autoSettled',
  SKIPPED: 'skipped',
  /** Open, but without a due date or with one after this month. */
  MOVED: 'moved',
} as const
export type GoneReason = (typeof GoneReason)[keyof typeof GoneReason]

export interface GoneDetails {
  readonly reason: GoneReason
  readonly amount: number | null
  readonly currency: string | null
  readonly paidAt: string | null
  readonly methodName: string | null
}

export interface Outcome {
  readonly item: QueueItem
  readonly kind: OutcomeKind
  /** The amount that counts for the sums: the paid one, else the known one of the snapshot. */
  readonly amount: number | null
  readonly currency: string | null
}

export interface GoneNotice {
  readonly id: string
  readonly details: GoneDetails
  /** The step that follows when the notice is dismissed. */
  readonly next: string | null
}

export interface QueueState {
  readonly items: Readonly<Record<string, QueueItem>>
  /** The number of items the session started with; it never changes. */
  readonly total: number
  /** The open items in the order of the queue; an item appears once. */
  readonly remaining: readonly string[]
  /** The step shown; null when the queue is empty. */
  readonly current: string | null
  readonly done: readonly Outcome[]
  readonly notice: GoneNotice | null
}

export const QueueActionType = {
  JUMP: 'jump',
  POSTPONE: 'postpone',
  FINISH: 'finish',
  GONE: 'gone',
  ADVANCE: 'advance',
} as const

type Finished =
  typeof OutcomeKind.SETTLED | typeof OutcomeKind.SKIPPED | typeof OutcomeKind.REMINDED

export type QueueAction =
  | { readonly type: typeof QueueActionType.JUMP; readonly id: string }
  | { readonly type: typeof QueueActionType.POSTPONE; readonly id: string }
  | {
      readonly type: typeof QueueActionType.FINISH
      readonly id: string
      readonly kind: Finished
      /** The amount that was paid; settled items only. */
      readonly paid?: { readonly amount: number; readonly currency: string }
    }
  | {
      readonly type: typeof QueueActionType.GONE
      readonly id: string
      readonly details: GoneDetails
    }
  | { readonly type: typeof QueueActionType.ADVANCE }

/** The month view rows that belong to the queue, in the order the server returned them. */
export function queueOf(rows: readonly PaymentMonthRowBody[]): QueueItem[] {
  return rows
    .filter((row) => row.payNow)
    .map((row) => ({
      id: row.id,
      title: row.title,
      amount: row.amount ?? null,
      currency: row.currency ?? null,
      dueDate: row.dueDate ?? null,
      overdue: row.overdue,
      dueInDays: row.dueInDays ?? null,
    }))
}

/** The state a session starts with: the first item is the step. */
export function startQueue(items: readonly QueueItem[]): QueueState {
  return {
    items: Object.fromEntries(items.map((item) => [item.id, item])),
    total: items.length,
    remaining: items.map((item) => item.id),
    current: items[0]?.id ?? null,
    done: [],
    notice: null,
  }
}

/** The item after `id` in the list, else the first other one (the queue wraps), else null. */
function nextAfter(list: readonly string[], id: string): string | null {
  const next = list[list.indexOf(id) + 1]
  return next ?? list.find((other) => other !== id) ?? null
}

function without(list: readonly string[], id: string): string[] {
  return list.filter((other) => other !== id)
}

function outcomeOf(
  state: QueueState,
  id: string,
  kind: OutcomeKind,
  paid: { amount: number | null; currency: string | null } | undefined,
): Outcome | null {
  const item = state.items[id]
  if (item === undefined) {
    return null
  }
  return {
    item,
    kind,
    amount: paid === undefined ? item.amount : paid.amount,
    currency: paid === undefined ? item.currency : paid.currency,
  }
}

function leave(state: QueueState, id: string, outcome: Outcome | null): QueueState {
  // The step moves on only when the item that left was the step shown.
  const current = state.current === id ? nextAfter(state.remaining, id) : state.current
  return {
    ...state,
    remaining: without(state.remaining, id),
    current,
    done: outcome === null ? state.done : [...state.done, outcome],
    notice: null,
  }
}

function postpone(state: QueueState, id: string): QueueState {
  const moved = [...without(state.remaining, id), id]
  const current = state.current === id ? nextAfter(state.remaining, id) : state.current
  return { ...state, remaining: moved, current: current ?? id, notice: null }
}

function gone(state: QueueState, id: string, details: GoneDetails): QueueState {
  const next = nextAfter(state.remaining, id)
  const left = leave(state, id, outcomeOf(state, id, OutcomeKind.ELSEWHERE, undefined))
  const shows = state.current === id
  return {
    ...left,
    current: shows ? id : left.current,
    notice: shows ? { id, details, next } : null,
  }
}

/**
 * The one place that decides what the queue does. An action about an item that
 * is not open any more changes nothing, so a repeated answer, a refetch or a
 * late response never repeats a step, reorders the queue or brings an item back.
 */
export function queueReducer(state: QueueState, action: QueueAction): QueueState {
  switch (action.type) {
    case QueueActionType.JUMP:
      return state.remaining.includes(action.id)
        ? { ...state, current: action.id, notice: null }
        : state
    case QueueActionType.POSTPONE:
      return state.remaining.includes(action.id) ? postpone(state, action.id) : state
    case QueueActionType.FINISH:
      return state.remaining.includes(action.id)
        ? leave(state, action.id, outcomeOf(state, action.id, action.kind, action.paid))
        : state
    case QueueActionType.GONE:
      return state.remaining.includes(action.id) ? gone(state, action.id, action.details) : state
    case QueueActionType.ADVANCE:
      return state.notice === null ? state : { ...state, current: state.notice.next, notice: null }
  }
}

/** True when nothing is left and no notice waits to be read. */
export function isComplete(state: QueueState): boolean {
  return state.remaining.length === 0 && state.notice === null
}

/** The place of the step in "3 z 9": the finished ones plus the one shown. */
export function positionOf(state: QueueState): number {
  const shown = state.current !== null && state.notice === null ? 1 : 0
  return Math.min(state.done.length + shown, state.total)
}

export const SegmentState = { DONE: 'done', NOW: 'now', PENDING: 'pending' } as const
export type SegmentState = (typeof SegmentState)[keyof typeof SegmentState]

/** One segment of the progress bar per item the session started with. */
export function segmentsOf(state: QueueState): SegmentState[] {
  const now = state.current !== null && state.notice === null ? 1 : 0
  return Array.from({ length: state.total }, (_unused, index) => {
    if (index < state.done.length) {
      return SegmentState.DONE
    }
    return index < state.done.length + now ? SegmentState.NOW : SegmentState.PENDING
  })
}

/** The neighbour of the step in the queue order; null at the ends. */
export function neighbourOf(state: QueueState, direction: -1 | 1): string | null {
  const index = state.current === null ? -1 : state.remaining.indexOf(state.current)
  return index < 0 ? null : (state.remaining[index + direction] ?? null)
}

export interface OutcomeSum {
  readonly count: number
  readonly totals: MoneyTotals
}

export type Summary = Readonly<Record<OutcomeKind, OutcomeSum>>

/** What the session did, per kind, with the known amounts summed per currency. */
export function summaryOf(state: QueueState): Summary {
  const sumOf = (kind: OutcomeKind): OutcomeSum => {
    const outcomes = state.done.filter((outcome) => outcome.kind === kind)
    return { count: outcomes.length, totals: sumByCurrency(outcomes) }
  }
  return {
    [OutcomeKind.SETTLED]: sumOf(OutcomeKind.SETTLED),
    [OutcomeKind.SKIPPED]: sumOf(OutcomeKind.SKIPPED),
    [OutcomeKind.REMINDED]: sumOf(OutcomeKind.REMINDED),
    [OutcomeKind.ELSEWHERE]: sumOf(OutcomeKind.ELSEWHERE),
  }
}

/**
 * Whether a payment still belongs to the queue: open with a due date that falls
 * in the month of `today` or earlier. Anything else is shown once and leaves.
 */
export function qualifies(occurrence: PaymentOccurrence, today: string): boolean {
  if (occurrence.status !== PaymentStatus.EXPECTED || !isSet(occurrence.dueDate)) {
    return false
  }
  return monthOfDate(occurrence.dueDate) <= monthOfDate(today)
}

function reasonOf(status: PaymentStatus): GoneReason {
  switch (status) {
    case PaymentStatus.PAID_MANUAL:
      return GoneReason.PAID
    case PaymentStatus.AUTO_SETTLED:
      return GoneReason.AUTO_SETTLED
    case PaymentStatus.SKIPPED:
      return GoneReason.SKIPPED
    case PaymentStatus.EXPECTED:
    case PaymentStatus.AWAITING_INVOICE:
      return GoneReason.MOVED
  }
}

/** The real state of a payment that left the queue, for the notice. */
export function goneDetailsOf(occurrence: PaymentOccurrence): GoneDetails {
  const method = occurrence.settledMethod
  return {
    reason: reasonOf(occurrence.status),
    amount: occurrence.amount ?? null,
    currency: occurrence.currency ?? null,
    paidAt: occurrence.paidAt ?? null,
    methodName: method === null || method === undefined ? null : method.name,
  }
}
