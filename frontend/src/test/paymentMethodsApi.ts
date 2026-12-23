import type {
  MeResponse,
  PageResponsePaymentMethodResponse,
  PaymentMethodRequest,
  PaymentMethodResponse,
  PaymentSettingsResponse,
} from '../shared/api/generated/types'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { person, session } from './personSession'

const API = ['', 'api', 'v1'].join('/')

export const ME_PATH = `${API}/me`
export const METHODS_PATH = `${API}/payment-methods`
export const SETTINGS_PATH = `${API}/payments/settings`
const LANGUAGE_PATH = `${API}/profile/language`
const TIME_ZONE_PATH = `${API}/profile/timezone`
const SESSIONS_PATH = `${API}/me/sessions`

export const NOTIFICATION_SETTINGS_PATH = `${API}/notification-settings`

export function methodPath(id: string): string {
  return `${METHODS_PATH}/${id}`
}

/** A stored method; a test changes only what it cares about. */
export function method(overrides: Partial<PaymentMethodResponse> = {}): PaymentMethodResponse {
  return {
    id: 'method-1',
    type: 'CASH',
    name: 'Gotówka',
    retired: false,
    singleUse: false,
    defaultServiceCount: 0,
    identityLocked: false,
    ...overrides,
  }
}

export function card(
  id: string,
  name: string,
  expiry: { month: number; year: number; expiresOn: string },
  overrides: Partial<PaymentMethodResponse> = {},
): PaymentMethodResponse {
  return method({
    id,
    type: 'CARD',
    name,
    lastFour: '4242',
    expiryMonth: expiry.month,
    expiryYear: expiry.year,
    expiresOn: expiry.expiresOn,
    expiryReminderMode: 'INHERIT',
    ...overrides,
  })
}

export function methodPage(
  items: readonly PaymentMethodResponse[],
): PageResponsePaymentMethodResponse {
  return { items: [...items], page: 0, size: 100, totalElements: items.length, totalPages: 1 }
}

export const DEFAULT_SETTINGS: PaymentSettingsResponse = {
  dueSoon: { enabled: true, days: 3 },
  missingInvoice: { enabled: false, days: 7 },
  serviceEnd: { enabled: false, days: 14 },
  cardExpiry: { enabled: false, days: 14 },
}

export interface MethodsServer {
  readonly respond: ApiResponder
  /** The methods the server holds now, active and retired. */
  readonly stored: () => readonly PaymentMethodResponse[]
}

type Overrides = Readonly<Record<string, ApiReply | Promise<ApiReply>>>

interface ServerOptions {
  readonly methods: readonly PaymentMethodResponse[]
  readonly overrides?: Overrides
  readonly settings?: PaymentSettingsResponse
  readonly pushoverConfigured?: boolean
  readonly language?: MeResponse['language']
}

function fromRequest(
  id: string,
  request: PaymentMethodRequest,
  stored?: PaymentMethodResponse,
): PaymentMethodResponse {
  return method({
    id,
    ...request,
    retired: stored?.retired ?? false,
    singleUse: request.singleUse ?? false,
    identityLocked: stored?.identityLocked ?? false,
    ...(stored?.usedAt === undefined ? {} : { usedAt: stored.usedAt }),
  })
}

function bodyOf(request: ApiRequest): unknown {
  return JSON.parse(String(request.data))
}

// The rest of the shell and of the Settings screen: the person, language, zone, sessions.
function personReply(request: ApiRequest, options: ServerOptions): ApiReply | undefined {
  const key = apiKey(request.method, request.url)
  const language = options.language ?? 'PL'

  if (key === apiKey('GET', ME_PATH)) {
    return { status: 200, data: person({ language }) }
  }

  if (key === apiKey('GET', LANGUAGE_PATH)) {
    return { status: 200, data: { effectiveLanguage: language, language: null } }
  }

  if (key === apiKey('GET', TIME_ZONE_PATH)) {
    return { status: 200, data: { effectiveZone: 'Europe/Warsaw', zone: null } }
  }

  return key === apiKey('GET', SESSIONS_PATH) ? { status: 200, data: [session()] } : undefined
}

function settingsReply(
  request: ApiRequest,
  options: ServerOptions,
  store: Store,
): ApiReply | undefined {
  const key = apiKey(request.method, request.url)

  if (key === apiKey('GET', SETTINGS_PATH)) {
    return { status: 200, data: store.settings }
  }

  if (key === apiKey('PUT', SETTINGS_PATH)) {
    store.settings = bodyOf(request) as PaymentSettingsResponse

    return { status: 200, data: store.settings }
  }

  if (key === apiKey('GET', NOTIFICATION_SETTINGS_PATH)) {
    return {
      status: 200,
      data: { available: true, configured: options.pushoverConfigured ?? true },
    }
  }

  return undefined
}

type ListInput = readonly PaymentMethodResponse[]

function listReply(request: ApiRequest, items: ListInput): ApiReply {
  const retired = (request.params as { retired?: boolean } | undefined)?.retired === true

  return { status: 200, data: methodPage(items.filter((item) => item.retired === retired)) }
}

interface Store {
  items: PaymentMethodResponse[]
  settings: PaymentSettingsResponse
}

function changeReply(request: ApiRequest, store: Store, one: PaymentMethodResponse): ApiReply {
  if (request.method === 'DELETE') {
    store.items = store.items.filter((item) => item.id !== one.id)

    return { status: 204 }
  }

  if (request.method === 'PUT') {
    const updated = fromRequest(one.id, bodyOf(request) as PaymentMethodRequest, one)

    store.items = store.items.map((item) => (item.id === one.id ? updated : item))

    return { status: 200, data: updated }
  }

  return { status: 200, data: one }
}

function methodReply(request: ApiRequest, store: Store): ApiReply | undefined {
  const key = apiKey(request.method, request.url)

  if (key === apiKey('GET', METHODS_PATH)) {
    return listReply(request, store.items)
  }

  if (key === apiKey('POST', METHODS_PATH)) {
    const id = `method-${String(store.items.length + 1)}`
    const created = fromRequest(id, bodyOf(request) as PaymentMethodRequest)

    store.items = [...store.items, created]

    return { status: 201, data: created }
  }

  const one = store.items.find((item) => request.url === methodPath(item.id))

  return one === undefined ? undefined : changeReply(request, store, one)
}

/** A small in-memory payments server: the list filtered by `retired`, create, update, delete, settings. */
export function methodsServer(options: ServerOptions): MethodsServer {
  const store: Store = {
    items: [...options.methods],
    settings: options.settings ?? DEFAULT_SETTINGS,
  }
  const respond: ApiResponder = (request) => {
    const override = options.overrides?.[apiKey(request.method, request.url)]

    return (
      override ??
      methodReply(request, store) ??
      personReply(request, options) ??
      settingsReply(request, options, store) ?? { status: 204 }
    )
  }

  return { respond, stored: () => store.items }
}

/** A failure+json body of the server for `mockApi` replies. */
export function errorReply(
  status: number,
  code: string,
  errors: readonly unknown[] = [],
): ApiReply {
  return { status, data: { status, code, detail: code, errors } }
}
