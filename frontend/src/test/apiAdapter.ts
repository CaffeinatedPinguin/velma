import { AxiosError, AxiosHeaders } from 'axios'
import type { AxiosResponse } from 'axios'
import { serverClient } from '../shared/api'

export interface ApiRequest {
  readonly method: string
  readonly url: string
  readonly xsrf: string | null
  readonly data: unknown
  readonly params: unknown
  readonly signal: AbortSignal | null
}

export interface ApiReply {
  readonly status: number
  readonly data?: unknown
  readonly headers?: Readonly<Record<string, string>>
}

export type ApiResponder = (request: ApiRequest) => ApiReply | Promise<ApiReply>

const originalAdapter = serverClient.defaults.adapter

// A request-recording adapter keeps behaviour tests on the real axios client:
// they assert the method, path, CSRF header and body instead of mocking modules.
export function mockApi(respond: ApiResponder): ApiRequest[] {
  const requests: ApiRequest[] = []

  serverClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
    const xsrfHeader = config.headers.get('X-XSRF-TOKEN')
    const rawSignal = config.signal
    const request: ApiRequest = {
      method: (config.method ?? 'get').toUpperCase(),
      url: config.url ?? '',
      xsrf: typeof xsrfHeader === 'string' ? xsrfHeader : null,
      data: config.data,
      params: config.params,
      signal: rawSignal !== undefined && rawSignal instanceof AbortSignal ? rawSignal : null,
    }

    requests.push(request)
    const reply = await respond(request)
    const response: AxiosResponse = {
      data: reply.data ?? null,
      status: reply.status,
      statusText: '',
      headers: new AxiosHeaders({ ...reply.headers }),
      config,
    }

    if (reply.status >= 200 && reply.status < 300) {
      return response
    }

    const errorCode = 'ERR_BAD_RESPONSE'

    throw new AxiosError('Request failed', errorCode, config, null, response)
  }

  return requests
}

export function restoreApi(): void {
  if (originalAdapter !== undefined) {
    serverClient.defaults.adapter = originalAdapter
  }
}

export function setXsrfCookie(value: string): void {
  document.cookie = `XSRF-TOKEN=${value}; path=/`
}

export function clearXsrfCookie(): void {
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
}

export function apiKey(method: string, path: string): string {
  return `${method.toUpperCase()} ${path}`
}
