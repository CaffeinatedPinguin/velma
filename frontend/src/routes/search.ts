import { z } from 'zod'
import { pageSearchOf } from '../features/search'
import { sanitizeInternalRedirect } from '../shared/routing/sanitizeInternalRedirect'

// Search values reach the route as strings, numbers or booleans (the router parses
// JSON in the address). A flag means `1` in any of those shapes; an absent or other
// value is dropped instead of failing the route, as before Zod (ADR 0008).
const searchFlag = z
  .preprocess((value) => String(value), z.literal('1'))
  .optional()
  .catch(undefined)

// `redirectTo` goes through the shared sanitizer before the login screen sees it;
// `error` keeps its presence flag and `expired` its `1` marker.
export const loginSearchSchema = z
  .object({
    redirectTo: z.string().optional().catch(undefined),
    error: z.unknown().optional(),
    expired: searchFlag,
  })
  .transform((search) => ({
    ...(search.redirectTo === undefined
      ? {}
      : { redirectTo: sanitizeInternalRedirect(search.redirectTo) }),
    ...(search.error === undefined ? {} : { error: true }),
    ...(search.expired === undefined ? {} : { expired: '1' }),
  }))

// The list screen opens its editor when the navigation asks for a new list.
export const listsSearchSchema = z
  .object({ new: searchFlag })
  .transform((search) => (search.new === undefined ? {} : { new: '1' }))

// The note list catalog opens its editor from the same `?new=1` navigation flag.
export const noteListsSearchSchema = z
  .object({ new: searchFlag })
  .transform((search) => (search.new === undefined ? {} : { new: '1' }))

// The list detail switch lives in the address, so a reload keeps the chosen view;
// the explicit parameter wins over the remembered list preference, and an
// unknown value is dropped instead of failing the route.
export const listDetailSearchSchema = z
  .object({ view: z.string().optional().catch(undefined) })
  .transform((search) => {
    if (search.view === 'kanban' || search.view === 'list') {
      return { view: search.view }
    }

    return {}
  })

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isUuid(value: string): boolean {
  return UUID.test(value)
}

// The note detail opened from search names its note in the address, so a reload
// keeps the panel open; an unknown shape is dropped instead of failing the route.
export const noteViewSearchSchema = z
  .object({ note: z.string().optional().catch(undefined) })
  .transform((search) => {
    if (search.note !== undefined && isUuid(search.note)) {
      return { note: search.note }
    }

    return {}
  })

// The search feature owns the rules of its address; the schema only drops values
// of a wrong type instead of failing the route.
export const searchPageSearchSchema = z
  .object({
    q: z.string().optional().catch(undefined),
    listId: z.string().optional().catch(undefined),
    inbox: z.unknown().optional(),
    module: z.unknown().optional(),
    taskListId: z.string().optional().catch(undefined),
  })
  .transform(pageSearchOf)

// The services list keeps its status and filters in the address, so opening a
// service, closing it, a reload and Back all keep them. A value that is not a
// list of texts is dropped; the screen reads the status and the modes itself.
const textList = z.array(z.string()).optional().catch(undefined)

// At run time the key holds `undefined`; the type calls it optional, so a link may leave it out.
const DROPPED = undefined as never

function listOf(value: string[] | undefined): string[] {
  return value === undefined || value.length === 0 ? DROPPED : value
}

// Optional in the type, so a link may leave a key out; the parsed search always has the key.
interface PaymentFilterSearch {
  tags?: string[]
  methods?: string[]
  settle?: string[]
}

interface PaymentMonthSearch extends PaymentFilterSearch {
  month?: string
  scope?: string
  open?: string
  add?: string
}

function paymentFilterSearch(search: {
  tags?: string[] | undefined
  methods?: string[] | undefined
  settle?: string[] | undefined
}): PaymentFilterSearch {
  return {
    tags: listOf(search.tags),
    methods: listOf(search.methods),
    settle: listOf(search.settle),
  }
}

const SERVICE_STATES: ReadonlySet<string> = new Set(['ENDED', 'ALL'])

interface ServicesSearchValue {
  state?: string
  tags?: string[]
  methods?: string[]
  settle?: string[]
}

// An unknown status is dropped (the list then shows the active services) and the
// router must not carry the raw text on, so a dropped key stays as `undefined`.
export const servicesSearchSchema = z
  .object({
    state: z.string().optional().catch(undefined),
    tags: textList,
    methods: textList,
    settle: textList,
  })
  .transform((search): ServicesSearchValue => ({
    state: search.state !== undefined && SERVICE_STATES.has(search.state) ? search.state : DROPPED,
    ...paymentFilterSearch(search),
  }))

const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/
const yearMonth = z.string().regex(YEAR_MONTH).optional().catch(undefined)

// The tag, method and settle filters of the payment screens. The router merges the
// validated search over the raw one, so a value that is dropped is returned as an
// explicit `undefined`: leaving the key out would let the raw text come back.
const paymentFilterShape = { tags: textList, methods: textList, settle: textList }

// The payments month keeps its month, scope, filters and the open payment in the
// address, so a reload, Back and a link show the same view. The month of today,
// the scope "to handle" and no open payment are the defaults and leave no trace.
export const paymentsMonthSearchSchema = z
  .object({
    month: yearMonth,
    scope: z.string().optional().catch(undefined),
    open: z.string().optional().catch(undefined),
    add: searchFlag,
    ...paymentFilterShape,
  })
  .transform((search): PaymentMonthSearch => ({
    month: search.month ?? DROPPED,
    scope: search.scope === 'all' ? 'all' : DROPPED,
    open: search.open === undefined || search.open === '' ? DROPPED : search.open,
    add: search.add === undefined ? DROPPED : '1',
    ...paymentFilterSearch(search),
  }))

// A payment on its own screen (a phone) carries the view it was opened from, so
// closing it returns to the same month and filters.
export const paymentsOccurrenceSearchSchema = z
  .object({
    month: yearMonth,
    scope: z.string().optional().catch(undefined),
    ...paymentFilterShape,
  })
  .transform((search): Omit<PaymentMonthSearch, 'open' | 'add'> => ({
    month: search.month ?? DROPPED,
    scope: search.scope === 'all' ? 'all' : DROPPED,
    ...paymentFilterSearch(search),
  }))

// The statistics window starts at `from`; the window that ends with this month is the default.
export const paymentsStatisticsSearchSchema = z
  .object({ from: yearMonth, ...paymentFilterShape })
  .transform((search): PaymentFilterSearch & { from?: string } => ({
    from: search.from ?? DROPPED,
    ...paymentFilterSearch(search),
  }))
