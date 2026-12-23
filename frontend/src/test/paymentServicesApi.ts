import type {
  MeResponse,
  NewPaymentServiceRequest,
  PageResponsePaymentServiceItemResponse,
  PageResponsePaymentServiceOccurrenceResponse,
  PaymentServiceItemResponse,
  PaymentServiceOccurrenceResponse,
  PaymentServiceReplaceRequest,
  PaymentServiceResponse,
} from '../shared/api/generated/types'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { method, methodsServer } from './paymentMethodsApi'
import { TAGS, tagPage, TAGS_PATH } from './tagsApi'

const API = ['', 'api', 'v1'].join('/')

export const SERVICES_PATH = `${API}/payments/services`

export function servicePath(id: string): string {
  return `${SERVICES_PATH}/${id}`
}

export function historyPath(id: string): string {
  return `${servicePath(id)}/occurrences`
}

export function schedulePath(id: string): string {
  return `${servicePath(id)}/schedule-change`
}

export function renewalPath(id: string): string {
  return `${servicePath(id)}/renewal`
}

/** A stored service; a test changes only what it cares about. */
export function service(overrides: Partial<PaymentServiceResponse> = {}): PaymentServiceResponse {
  return {
    id: 'svc-power',
    title: 'Prąd',
    type: 'BILL',
    state: 'ACTIVE',
    settleMode: 'MANUAL',
    autoRenew: true,
    defaultAmount: 186.4,
    currency: 'PLN',
    description: 'Licznik w mieszkaniu',
    endDate: null,
    method: { id: 'transfer', name: 'Przelew', retired: false, type: 'BANK_ACCOUNT' },
    nextDueDate: '2026-12-28',
    next: null,
    previous: null,
    provider: {
      url: 'https://example.com',
      login: 'klient@example.com',
      customerNumber: '000123',
      phone: '500 000 000',
      recipient: 'Przykładowa Energia',
      accountNumber: 'PL00 0000 0000 0000 0000 0000 0000',
      transferTitle: 'Prąd, klient 000123',
    },
    reminders: {},
    schedule: {
      anchor: '2026-01-10',
      effectiveFrom: '2026-01-10',
      interval: 1,
      unit: 'MONTHS',
      variant: 'FIXED_DAY',
    },
    tags: [{ id: 'tag-home', name: 'Dom', color: 'BLUE' }],
    ...overrides,
  }
}

export function toItem(stored: PaymentServiceResponse): PaymentServiceItemResponse {
  return {
    id: stored.id,
    title: stored.title,
    type: stored.type,
    state: stored.state,
    settleMode: stored.settleMode,
    defaultAmount: stored.defaultAmount ?? null,
    currency: stored.currency ?? null,
    endDate: stored.endDate ?? null,
    method: stored.method ?? null,
    nextDueDate: stored.nextDueDate ?? null,
    schedule: stored.schedule,
    tags: stored.tags,
  }
}

export function occurrence(
  id: string,
  overrides: Partial<PaymentServiceOccurrenceResponse> = {},
): PaymentServiceOccurrenceResponse {
  return {
    id,
    origin: 'SCHEDULE',
    status: 'EXPECTED',
    overdue: false,
    amount: 186.4,
    currency: 'PLN',
    dueDate: '2026-12-10',
    expectedDate: '2026-12-10',
    ...overrides,
  }
}

function page<Item>(
  items: readonly Item[],
  request: ApiRequest,
): {
  items: Item[]
  page: number
  size: number
  totalElements: number
  totalPages: number
} {
  const { page: number = 0, size = 100 } = request.params as { page?: number; size?: number }
  const totalPages = Math.max(1, Math.ceil(items.length / size))

  return {
    items: items.slice(number * size, (number + 1) * size),
    page: number,
    size,
    totalElements: items.length,
    totalPages,
  }
}

export interface ServicesServer {
  readonly respond: ApiResponder
  readonly stored: () => readonly PaymentServiceResponse[]
}

interface ServerOptions {
  readonly services: readonly PaymentServiceResponse[]
  readonly history?: Readonly<Record<string, readonly PaymentServiceOccurrenceResponse[]>>
  readonly methods?: Parameters<typeof methodsServer>[0]['methods']
  readonly overrides?: Readonly<Record<string, ApiReply>>
  readonly language?: MeResponse['language']
  /** Answers first; undefined passes the request on to the in-memory server. */
  readonly onRequest?: (request: ApiRequest) => ApiReply | undefined
}

export function jsonBody(request: ApiRequest): Record<string, unknown> {
  return typeof request.data === 'string'
    ? (JSON.parse(request.data) as Record<string, unknown>)
    : {}
}

function tagsOf(tagIds: readonly string[] | null | undefined): PaymentServiceResponse['tags'] {
  return (tagIds ?? []).map((tagId) => ({
    id: tagId,
    name: TAGS.find((tag) => tag.id === tagId)?.name ?? tagId,
    color: null,
  }))
}

type Written = PaymentServiceReplaceRequest | NewPaymentServiceRequest

function scheduleOf(
  request: Written,
  base: PaymentServiceResponse['schedule'],
): PaymentServiceResponse['schedule'] {
  if (!('schedule' in request)) {
    return base
  }

  return { ...request.schedule, effectiveFrom: request.schedule.anchor }
}

function fromRequest(
  id: string,
  request: Written,
  before: PaymentServiceResponse | null,
): PaymentServiceResponse {
  const base = before ?? service({ id })

  return {
    ...base,
    title: request.title,
    type: request.type,
    settleMode: request.settleMode ?? 'MANUAL',
    autoRenew: request.autoRenew ?? true,
    defaultAmount: request.defaultAmount ?? null,
    currency: request.currency ?? null,
    description: request.description ?? null,
    endDate: request.endDate ?? null,
    provider: request.provider ?? {},
    tags: tagsOf(request.tagIds),
    schedule: scheduleOf(request, base.schedule),
  }
}

/** The in-memory store of the stored services behind `servicesServer`. */
class Store {
  items: PaymentServiceResponse[]

  constructor(items: readonly PaymentServiceResponse[]) {
    this.items = [...items]
  }

  add(request: ApiRequest): ApiReply {
    const created = fromRequest(
      `svc-${String(this.items.length + 1)}`,
      jsonBody(request) as unknown as Written,
      null,
    )

    this.items = [...this.items, created]

    return { status: 201, data: created }
  }

  replace(one: PaymentServiceResponse, next: PaymentServiceResponse): ApiReply {
    this.items = this.items.map((item) => (item.id === one.id ? next : item))

    return { status: 200, data: next }
  }

  /** Create, renew, change the rhythm, update and delete. */
  write(request: ApiRequest): ApiReply | undefined {
    if (request.url === SERVICES_PATH && request.method === 'POST') {
      return this.add(request)
    }

    const owner = this.items.find((item) => request.url.startsWith(servicePath(item.id)))

    if (owner === undefined) {
      return undefined
    }

    if (request.url === renewalPath(owner.id)) {
      return this.add(request)
    }

    if (request.url === schedulePath(owner.id)) {
      const schedule = { ...owner.schedule, ...jsonBody(request) }

      return this.replace(owner, { ...owner, schedule })
    }

    return this.single(owner, request)
  }

  private single(owner: PaymentServiceResponse, request: ApiRequest): ApiReply {
    if (request.method === 'DELETE') {
      this.items = this.items.filter((item) => item.id !== owner.id)

      return { status: 204 }
    }

    if (request.method === 'PUT') {
      return this.replace(
        owner,
        fromRequest(owner.id, jsonBody(request) as unknown as Written, owner),
      )
    }

    return { status: 200, data: owner }
  }
}

function listReply(store: Store, request: ApiRequest): ApiReply {
  const state = (request.params as { state?: string }).state ?? 'ACTIVE'
  const listed = store.items.filter((item) => state === 'ALL' || item.state === state)
  const reply: PageResponsePaymentServiceItemResponse = page(listed.map(toItem), request)

  return { status: 200, data: reply }
}

function historyReply(
  store: Store,
  options: ServerOptions,
  request: ApiRequest,
): ApiReply | undefined {
  const owner = store.items.find((item) => request.url === historyPath(item.id))

  if (owner === undefined) {
    return undefined
  }

  const reply: PageResponsePaymentServiceOccurrenceResponse = page(
    options.history?.[owner.id] ?? [],
    request,
  )

  return { status: 200, data: reply }
}

function read(store: Store, options: ServerOptions, request: ApiRequest): ApiReply | undefined {
  if (request.method !== 'GET') {
    return undefined
  }

  if (request.url === SERVICES_PATH) {
    return listReply(store, request)
  }

  if (request.url === TAGS_PATH) {
    return { status: 200, data: tagPage(TAGS) }
  }

  return historyReply(store, options, request)
}

/** A small in-memory server of the services, their history, tags and methods. */
export function servicesServer(options: ServerOptions): ServicesServer {
  const store = new Store(options.services)
  const others = methodsServer({
    methods: options.methods ?? [method()],
    ...(options.language === undefined ? {} : { language: options.language }),
  }).respond
  const respond: ApiResponder = (request) =>
    options.onRequest?.(request) ??
    options.overrides?.[apiKey(request.method, request.url)] ??
    read(store, options, request) ??
    store.write(request) ??
    others(request)

  return { respond, stored: () => store.items }
}
