import { OccurrenceBucket } from '../../../shared/api/generated/enums'
import type { PaymentMonthRowBody } from '../../../shared/api/generated/types'
import { sumByCurrency } from '../format/money'
import type { MoneyTotals } from '../format/money'

export const GroupKind = {
  OVERDUE: 'overdue',
  DATE: 'date',
  AWAITING: 'awaiting',
  SETTLED: 'settled',
  SKIPPED: 'skipped',
} as const
export type GroupKind = (typeof GroupKind)[keyof typeof GroupKind]

export interface RowGroup {
  readonly key: string
  readonly kind: GroupKind
  /** The due date of a `DATE` group. */
  readonly date: string | null
  readonly rows: readonly PaymentMonthRowBody[]
}

function byDueDate(left: PaymentMonthRowBody, right: PaymentMonthRowBody): number {
  return (left.dueDate ?? '').localeCompare(right.dueDate ?? '')
}

function ofBucket(
  rows: readonly PaymentMonthRowBody[],
  bucket: OccurrenceBucket,
): PaymentMonthRowBody[] {
  return rows.filter((row) => row.bucket === bucket)
}

function dateGroups(rows: readonly PaymentMonthRowBody[]): RowGroup[] {
  const byDate = new Map<string, PaymentMonthRowBody[]>()

  for (const row of ofBucket(rows, OccurrenceBucket.DUE).sort(byDueDate)) {
    const date = row.dueDate ?? ''

    byDate.set(date, [...(byDate.get(date) ?? []), row])
  }

  return [...byDate].map(([date, group]) => ({
    key: `date-${date}`,
    kind: GroupKind.DATE,
    date,
    rows: group,
  }))
}

function single(kind: GroupKind, rows: readonly PaymentMonthRowBody[]): RowGroup[] {
  return rows.length === 0 ? [] : [{ key: kind, kind, date: null, rows }]
}

/**
 * The groups of the table in order: overdue (carried ones included, once), one
 * group per due date, waiting for an invoice (dateless ones last), and with
 * `withClosed` the settled and the skipped. Each row appears in one group.
 */
export function groupRows(rows: readonly PaymentMonthRowBody[], withClosed: boolean): RowGroup[] {
  const awaiting = [
    ...ofBucket(rows, OccurrenceBucket.AWAITING_INVOICE).filter((row) => !row.undated),
    ...ofBucket(rows, OccurrenceBucket.AWAITING_INVOICE).filter((row) => row.undated),
  ]

  return [
    ...single(GroupKind.OVERDUE, ofBucket(rows, OccurrenceBucket.OVERDUE).sort(byDueDate)),
    ...dateGroups(rows),
    ...single(GroupKind.AWAITING, awaiting),
    ...(withClosed
      ? [
          ...single(GroupKind.SETTLED, ofBucket(rows, OccurrenceBucket.SETTLED)),
          ...single(GroupKind.SKIPPED, ofBucket(rows, OccurrenceBucket.SKIPPED)),
        ]
      : []),
  ]
}

interface Amounted {
  readonly amount?: number | null | undefined
  readonly currency?: string | null | undefined
}

/**
 * The sum of a group per currency, by `sumByCurrency`. A currency whose every
 * amount is unknown is left out: it has no sum, and it is never shown as zero.
 */
export function groupSums(rows: readonly Amounted[]): MoneyTotals {
  const items = rows.map((row) => ({ amount: row.amount ?? null, currency: row.currency ?? null }))
  const all = sumByCurrency(items)
  const knownIn = (currency: string): number =>
    items.filter((item) => item.currency === currency && item.amount !== null).length

  return {
    totals: all.totals.filter((total) => knownIn(total.currency) > 0),
    unattributedUnknown: all.unattributedUnknown,
  }
}
