import { screen } from '@testing-library/react'
import type {
  MeResponse,
  PaymentAmountTotalBody,
  PaymentMonthResponse,
  PaymentMonthRowBody,
  PaymentStatisticsResponse,
} from '../shared/api/generated/types'
import { mockApi } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { OCCURRENCES_PATH, occurrence, occurrenceServer } from './paymentOccurrencesApi'
import { renderApp } from './renderApp'
import type { RenderedApp } from './renderApp'

const API = ['', 'api', 'v1'].join('/')

export const DASHBOARD_PATH = `${API}/payments/dashboard`
export const STATISTICS_PATH = `${API}/payments/statistics`

/** A server sum; a test changes only what it cares about. */
export function total(
  known: number,
  overrides: Partial<PaymentAmountTotalBody> = {},
): PaymentAmountTotalBody {
  return { hasData: true, incomplete: false, known, knownCount: 1, unknownCount: 0, ...overrides }
}

export const NO_DATA: PaymentAmountTotalBody = {
  hasData: false,
  incomplete: false,
  known: 0,
  knownCount: 0,
  unknownCount: 0,
}

export const UNKNOWN: PaymentAmountTotalBody = {
  hasData: true,
  incomplete: true,
  known: 0,
  knownCount: 0,
  unknownCount: 1,
}

/** A dashboard row; a test changes only what it cares about. */
export function row(overrides: Partial<PaymentMonthRowBody> = {}): PaymentMonthRowBody {
  return {
    id: 'occ-1',
    title: 'Czynsz',
    bucket: 'DUE',
    status: 'EXPECTED',
    origin: 'SCHEDULE',
    amount: 2450,
    currency: 'PLN',
    dueDate: '2026-12-28',
    dueInDays: 5,
    month: '2026-12',
    carried: false,
    overdue: false,
    payNow: true,
    undated: false,
    tags: [],
    method: { id: 'transfer', name: 'Przelew', retired: false, type: 'BANK_ACCOUNT' },
    ...overrides,
  }
}

/** A month answer with nothing in it; a test fills in what it checks. */
export function month(overrides: Partial<PaymentMonthResponse> = {}): PaymentMonthResponse {
  return {
    month: '2026-12',
    today: '2026-12-23',
    rows: [],
    projections: [],
    currencies: [],
    owed: { awaitingCount: 0, currencies: [], overdueCount: 0, queueCount: 0 },
    progress: { settled: 0, total: 0 },
    averageMonthlyCost: [],
    history: [],
    ...overrides,
  }
}

export function statistics(
  overrides: Partial<PaymentStatisticsResponse> = {},
): PaymentStatisticsResponse {
  return {
    from: '2026-07',
    months: ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'],
    skipped: [],
    tables: [],
    ...overrides,
  }
}

type Answer<Data> = Data | ((request: ApiRequest) => ApiReply)

interface ServerOptions {
  readonly month?: Answer<PaymentMonthResponse>
  readonly statistics?: Answer<PaymentStatisticsResponse>
  readonly language?: MeResponse['language']
  /** Fixed answers by `METHOD url`, before the in-memory server. */
  readonly overrides?: Readonly<Record<string, ApiReply>>
}

function answer<Data>(
  value: Answer<Data> | undefined,
  fallback: Data,
  request: ApiRequest,
): ApiReply {
  const chosen = value ?? fallback

  return typeof chosen === 'function'
    ? (chosen as (request: ApiRequest) => ApiReply)(request)
    : { status: 200, data: chosen }
}

export function dashboardServer(options: ServerOptions): ApiResponder {
  const base = occurrenceServer({ occurrence: occurrence(), language: options.language ?? 'PL' })

  return (request) => {
    const fixed = options.overrides?.[`${request.method} ${request.url}`]

    if (fixed !== undefined) {
      return fixed
    }

    if (request.method === 'GET' && request.url === DASHBOARD_PATH) {
      return answer(options.month, month(), request)
    }

    if (request.method === 'GET' && request.url === STATISTICS_PATH) {
      return answer(options.statistics, statistics(), request)
    }

    const opened = request.url.startsWith(`${OCCURRENCES_PATH}/`) && request.method === 'GET'

    if (opened) {
      return {
        status: 200,
        data: occurrence({ id: request.url.slice(OCCURRENCES_PATH.length + 1) }),
      }
    }

    return base.respond(request)
  }
}

export interface OpenedMonth extends RenderedApp {
  readonly requests: ApiRequest[]
}

/** Renders the app at a payments address and waits for the given text. */
export async function openPayments(
  path: string,
  options: ServerOptions,
  ready: string | RegExp,
): Promise<OpenedMonth> {
  const requests = mockApi(dashboardServer(options))
  const app = renderApp(path)

  await screen.findAllByText(ready)

  return { ...app, requests }
}

/** The query parameters of the calls to one address. */
export function callsTo(requests: readonly ApiRequest[], url: string): Record<string, unknown>[] {
  return requests
    .filter((request) => request.method === 'GET' && request.url === url)
    .map((request) => (request.params ?? {}) as Record<string, unknown>)
}
