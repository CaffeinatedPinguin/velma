import { screen } from '@testing-library/react'
import type { PaymentOccurrenceResponse } from '../shared/api/generated/types'
import { mockApi } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { errorReply, method, methodsServer } from './paymentMethodsApi'
import { renderApp } from './renderApp'
import { TAGS, tagPage } from './tagsApi'

const API = ['', 'api', 'v1'].join('/')
export const OCCURRENCES_PATH = `${API}/payments/occurrences`
export const TAGS_PATH = `${API}/tags`

export const OCCURRENCE_ID = 'occ-1'

export function occurrencePath(id: string = OCCURRENCE_ID): string {
  return `${OCCURRENCES_PATH}/${id}`
}

export const TRANSFER_PROVIDER = {
  recipient: 'Przykładowa Spółdzielnia',
  accountNumber: 'PL00 0000 0000 0000 0000 0000 0000',
  transferTitle: 'Czynsz 01/2027',
  url: 'https://provider.example.com',
}

/** A stored payment; a test changes only what it cares about. */
export function occurrence(
  overrides: Partial<PaymentOccurrenceResponse> = {},
): PaymentOccurrenceResponse {
  return {
    id: OCCURRENCE_ID,
    title: 'Czynsz',
    status: 'EXPECTED',
    origin: 'SCHEDULE',
    bucket: 'DUE',
    overdue: false,
    amount: 2450,
    currency: 'PLN',
    dueDate: '2027-01-02',
    dashboardMonth: '2027-01',
    tags: [],
    ...overrides,
  }
}

type Overrides = Readonly<Record<string, ApiReply | Promise<ApiReply>>>

export interface OccurrenceServer {
  readonly respond: ApiResponder
  readonly stored: () => PaymentOccurrenceResponse
}

interface ServerOptions {
  readonly occurrence: PaymentOccurrenceResponse
  readonly overrides?: Overrides
  readonly language?: 'PL' | 'EN'
}

function settled(
  current: PaymentOccurrenceResponse,
  body: Record<string, unknown>,
): PaymentOccurrenceResponse {
  const skipped = body.status === 'SKIPPED'
  return {
    ...current,
    status: skipped ? 'SKIPPED' : 'PAID_MANUAL',
    bucket: skipped ? 'SKIPPED' : 'SETTLED',
    amount: skipped ? current.amount : Number(body.amount),
    currency: typeof body.currency === 'string' ? body.currency : current.currency,
    paidAt: skipped ? null : String(body.paidAt),
  }
}

/** One occurrence in memory, with the settle, reopen, correct and delete answers. */
export function occurrenceServer(options: ServerOptions): OccurrenceServer {
  let current = options.occurrence
  const base = methodsServer({
    methods: [method({ id: 'cash', name: 'Gotówka' })],
    language: options.language ?? 'PL',
  })
  const respond: ApiResponder = (request: ApiRequest) => {
    const key = `${request.method} ${request.url}`
    const override = options.overrides?.[key]
    if (override !== undefined) {
      return override
    }
    const body = (): Record<string, unknown> =>
      JSON.parse(String(request.data)) as Record<string, unknown>
    if (key === `GET ${occurrencePath(current.id)}`) {
      return { status: 200, data: current }
    }
    if (key === `POST ${occurrencePath(current.id)}/settle`) {
      current = settled(current, body())
      return { status: 200, data: current }
    }
    if (key === `POST ${occurrencePath(current.id)}/reopen`) {
      current = { ...current, status: 'EXPECTED', bucket: 'DUE', paidAt: null }
      return { status: 200, data: current }
    }
    if (key === `PUT ${occurrencePath(current.id)}`) {
      current = { ...current, ...body(), status: current.status }
      return { status: 200, data: current }
    }
    if (key === `DELETE ${occurrencePath(current.id)}`) {
      return { status: 204 }
    }
    if (key === `POST ${OCCURRENCES_PATH}`) {
      return { status: 201, data: { ...occurrence({ id: 'new', origin: 'ONE_OFF' }), ...body() } }
    }
    if (/^POST .*\/payments\/services\/[^/]+\/occurrences$/.test(key)) {
      return {
        status: 201,
        data: { ...occurrence({ id: 'new', origin: 'ADDITIONAL' }), ...body() },
      }
    }
    if (key === `GET ${TAGS_PATH}`) {
      return { status: 200, data: tagPage(TAGS) }
    }
    return base.respond(request)
  }
  return { respond, stored: () => current }
}

export function openOccurrence(options: ServerOptions): {
  readonly requests: ApiRequest[]
  readonly server: OccurrenceServer
} {
  const server = occurrenceServer(options)
  const requests = mockApi(server.respond)
  renderApp(occurrencePath(options.occurrence.id).replace(API, ''))
  return { requests, server }
}

export async function findPanel(name: string): Promise<HTMLElement> {
  return screen.findByRole('region', { name })
}

export { errorReply }
