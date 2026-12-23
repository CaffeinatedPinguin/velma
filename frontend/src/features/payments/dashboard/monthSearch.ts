import { filtersOfAddress, filtersToAddress } from '../components/paymentFilters'
import type { PaymentFilterValue } from '../components/paymentFilters'
import { monthOfDate } from '../format/months'

/** What the address keeps of the month view (see `paymentsMonthSearchSchema`). */
export interface MonthSearch {
  month?: string | undefined
  scope?: string | undefined
  open?: string | undefined
  add?: string | undefined
  tags?: string[] | undefined
  methods?: string[] | undefined
  settle?: string[] | undefined
}

/** The list shows what needs handling, or every payment of the month. */
export const MonthScope = { TODO: 'todo', ALL: 'all' } as const
export type MonthScope = (typeof MonthScope)[keyof typeof MonthScope]

/** The whole state of the view that the address holds. */
export interface MonthView {
  /** The chosen month; null is the month of today, which follows midnight. */
  readonly month: string | null
  readonly scope: MonthScope
  readonly filters: PaymentFilterValue
  readonly open: string | null
  readonly adding: boolean
}

export function viewOf(search: MonthSearch): MonthView {
  return {
    month: search.month ?? null,
    scope: search.scope === MonthScope.ALL ? MonthScope.ALL : MonthScope.TODO,
    filters: filtersOfAddress(search),
    open: search.open ?? null,
    adding: search.add === '1',
  }
}

/** The month shown, given today's date. */
export function shownMonth(view: MonthView, today: string): string {
  return view.month ?? monthOfDate(today)
}

/** The address of a view; the defaults leave no trace, and the month of today is no month. */
export function searchOf(view: MonthView, today: string): MonthSearch {
  const current = view.month === null || view.month === monthOfDate(today)
  return {
    ...(current ? {} : { month: view.month }),
    ...(view.scope === MonthScope.ALL ? { scope: MonthScope.ALL } : {}),
    ...(view.open === null ? {} : { open: view.open }),
    ...(view.adding ? { add: '1' } : {}),
    ...filtersToAddress(view.filters),
  }
}

/** The part of the view a payment on its own screen and the settle session carry. */
export function carriedSearch(view: MonthView, today: string): MonthSearch {
  const {
    open: _open,
    add: _add,
    ...rest
  } = searchOf({ ...view, open: null, adding: false }, today)
  return rest
}
