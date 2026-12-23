import { screen } from '@testing-library/react'
import type {
  MeResponse,
  PaymentMonthRowBody,
  PaymentOccurrenceResponse,
} from '../shared/api/generated/types'
import { mockApi } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { DASHBOARD_PATH, month, row } from './paymentDashboardApi'
import { method, methodsServer } from './paymentMethodsApi'
import { occurrence, OCCURRENCES_PATH, TRANSFER_PROVIDER } from './paymentOccurrencesApi'
import { renderApp } from './renderApp'
import type { RenderedApp } from './renderApp'

export interface SettleItem {
  readonly id: string
  readonly title: string
  readonly amount: number | null
  readonly currency?: string
  readonly dueDate?: string
}

/** The queue row and the stored payment of one item of a session. */
export function itemOf(item: SettleItem): {
  readonly row: PaymentMonthRowBody
  readonly stored: PaymentOccurrenceResponse
} {
  const dueDate = item.dueDate ?? '2026-12-28'
  const currency = item.currency ?? 'PLN'

  return {
    row: row({
      id: item.id,
      title: item.title,
      amount: item.amount,
      currency,
      dueDate,
      overdue: dueDate < '2026-12-23',
    }),
    stored: occurrence({
      id: item.id,
      title: item.title,
      amount: item.amount,
      currency,
      dueDate,
      overdue: dueDate < '2026-12-23',
      provider: TRANSFER_PROVIDER,
    }),
  }
}

type Overrides = Readonly<Record<string, ApiReply | Promise<ApiReply>>>

export interface SettleServer {
  readonly respond: ApiResponder
  /** Changes a stored payment as another browser tab would. */
  readonly change: (id: string, patch: Partial<PaymentOccurrenceResponse>) => void
  /** Replaces the rows the dashboard answers with. */
  readonly setRows: (rows: PaymentMonthRowBody[]) => void
  /** While on, loading this payment fails with a server error. */
  readonly failLoads: (id: string, on: boolean) => void
  /** While on, the dashboard answers with a server error. */
  readonly failDashboard: (on: boolean) => void
}

interface ServerOptions {
  readonly items: readonly SettleItem[]
  readonly overrides?: Overrides
  readonly language?: MeResponse['language']
}

function bodyOf(request: ApiRequest): Record<string, unknown> {
  return JSON.parse(String(request.data)) as Record<string, unknown>
}

function settledFrom(
  stored: PaymentOccurrenceResponse,
  body: Record<string, unknown>,
): PaymentOccurrenceResponse {
  const skipped = body.status === 'SKIPPED'

  return skipped
    ? { ...stored, status: 'SKIPPED', bucket: 'SKIPPED' }
    : {
        ...stored,
        status: 'PAID_MANUAL',
        bucket: 'SETTLED',
        amount: Number(body.amount),
        currency: typeof body.currency === 'string' ? body.currency : (stored.currency ?? null),
        paidAt: String(body.paidAt),
      }
}

type Stored = Map<string, PaymentOccurrenceResponse>

/** The answers of one payment: load it, settle or skip it. */
function paymentReply(
  stored: Stored,
  failing: ReadonlySet<string>,
  request: ApiRequest,
  rest: string,
): ApiReply {
  const [id = '', action] = rest.split('/')
  const current = stored.get(id)

  if (current === undefined) {
    return { status: 404 }
  }

  if (request.method === 'POST' && action === 'settle') {
    const next = settledFrom(current, bodyOf(request))

    stored.set(id, next)

    return { status: 200, data: next }
  }

  if (action === 'reminder') {
    const next = {
      ...current,
      reminderDate: request.method === 'PUT' ? String(bodyOf(request).date) : null,
    }

    stored.set(id, next)

    return { status: 200, data: next }
  }

  return failing.has(id) ? { status: 500 } : { status: 200, data: current }
}

function controls(
  stored: Stored,
  failing: Set<string>,
): Pick<SettleServer, 'change' | 'failLoads'> {
  return {
    change: (id, patch) => {
      const current = stored.get(id)

      if (current !== undefined) {
        stored.set(id, { ...current, ...patch })
      }
    },
    failLoads: (id, on) => {
      if (on) {
        failing.add(id)
      } else {
        failing.delete(id)
      }
    },
  }
}

/** The dashboard of the month of today and the payments of a session, in memory. */
export function settleServer(options: ServerOptions): SettleServer {
  const built = options.items.map(itemOf)
  const shown = { rows: built.map((entry) => entry.row) }
  const failing = new Set<string>()
  const dashboard = { failing: false }
  const stored: Stored = new Map(built.map((entry) => [entry.stored.id, entry.stored]))
  const base = methodsServer({
    methods: [method({ id: 'cash', name: 'Gotówka' })],
    language: options.language ?? 'PL',
  })
  const respond: ApiResponder = (request) => {
    const override = options.overrides?.[`${request.method} ${request.url}`]

    if (override !== undefined) {
      return override
    }

    if (request.method === 'GET' && request.url === DASHBOARD_PATH) {
      return dashboard.failing
        ? { status: 500 }
        : { status: 200, data: month({ rows: shown.rows }) }
    }

    const prefix = `${OCCURRENCES_PATH}/`

    return request.url.startsWith(prefix)
      ? paymentReply(stored, failing, request, request.url.slice(prefix.length))
      : base.respond(request)
  }

  return {
    respond,
    ...controls(stored, failing),
    setRows: (next) => {
      shown.rows = next
    },
    failDashboard: (on) => {
      dashboard.failing = on
    },
  }
}

export interface OpenedSession extends RenderedApp {
  readonly requests: ApiRequest[]
  readonly server: SettleServer
}

/** Renders the settle session at an address and waits for its first step. */
export async function openSession(
  options: ServerOptions,
  address = '/payments/settle',
  ready: string | null = options.items[0]?.title ?? null,
): Promise<OpenedSession> {
  const server = settleServer(options)
  const requests = mockApi(server.respond)
  const app = renderApp(address)

  if (ready !== null) {
    await screen.findByRole('region', { name: ready })
  }

  return { ...app, requests, server }
}
