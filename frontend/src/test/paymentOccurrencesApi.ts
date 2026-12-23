import { screen } from '@testing-library/react'
import type { MeResponse, PaymentOccurrenceResponse } from '../shared/api/generated/types'
import { mockApi } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { errorReply, method, methodsServer } from './paymentMethodsApi'
import { SERVICES_PATH, service, toItem } from './paymentServicesApi'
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
  readonly language?: MeResponse['language']
}

type Body = Record<string, unknown>

function settled(current: PaymentOccurrenceResponse, body: Body): PaymentOccurrenceResponse {
  const skipped = body.status === 'SKIPPED'
  return {
    ...current,
    status: skipped ? 'SKIPPED' : 'PAID_MANUAL',
    bucket: skipped ? 'SKIPPED' : 'SETTLED',
    amount: skipped ? (current.amount ?? null) : Number(body.amount),
    currency: typeof body.currency === 'string' ? body.currency : (current.currency ?? null),
    paidAt: skipped ? null : String(body.paidAt),
  }
}

function bodyOf(request: ApiRequest): Body {
  return JSON.parse(String(request.data)) as Body
}

/** A stateless answer for the routes that do not change the stored payment. */
function staticReply(request: ApiRequest): ApiReply | undefined {
  const key = `${request.method} ${request.url}`
  if (key === `POST ${OCCURRENCES_PATH}`) {
    return {
      status: 201,
      data: { ...occurrence({ id: 'new', origin: 'ONE_OFF' }), ...bodyOf(request) },
    }
  }
  if (request.method === 'POST' && request.url.startsWith(`${API}/payments/services/`)) {
    return {
      status: 201,
      data: { ...occurrence({ id: 'new', origin: 'ADDITIONAL' }), ...bodyOf(request) },
    }
  }
  if (key === `GET ${SERVICES_PATH}`) {
    const items = [
      toItem(service()),
      toItem(service({ id: 'svc-eur', title: 'Hosting', currency: 'EUR' })),
    ]
    return { status: 200, data: { items, page: 0, size: 100, totalElements: 2, totalPages: 1 } }
  }
  return key === `GET ${TAGS_PATH}` ? { status: 200, data: tagPage(TAGS) } : undefined
}

/** One occurrence in memory, with the settle, reopen, correct and delete answers. */
export function occurrenceServer(options: ServerOptions): OccurrenceServer {
  let current = options.occurrence
  const base = methodsServer({
    methods: [method({ id: 'cash', name: 'Gotówka' })],
    language: options.language ?? 'PL',
  })
  const changes: Readonly<Record<string, (request: ApiRequest) => ApiReply>> = {
    [`GET ${occurrencePath(current.id)}`]: () => ({ status: 200, data: current }),
    [`POST ${occurrencePath(current.id)}/settle`]: (request) => {
      current = settled(current, bodyOf(request))
      return { status: 200, data: current }
    },
    [`POST ${occurrencePath(current.id)}/reopen`]: () => {
      current = { ...current, status: 'EXPECTED', bucket: 'DUE', paidAt: null }
      return { status: 200, data: current }
    },
    [`PUT ${occurrencePath(current.id)}`]: (request) => {
      current = { ...current, ...bodyOf(request), status: current.status }
      return { status: 200, data: current }
    },
    [`PUT ${occurrencePath(current.id)}/reminder`]: (request) => {
      current = { ...current, reminderDate: String(bodyOf(request).date) }
      return { status: 200, data: current }
    },
    [`DELETE ${occurrencePath(current.id)}/reminder`]: () => {
      current = { ...current, reminderDate: null }
      return { status: 200, data: current }
    },
    [`DELETE ${occurrencePath(current.id)}`]: () => ({ status: 204 }),
  }
  const respond: ApiResponder = (request) => {
    const key = `${request.method} ${request.url}`
    return (
      options.overrides?.[key] ??
      changes[key]?.(request) ??
      staticReply(request) ??
      base.respond(request)
    )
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
