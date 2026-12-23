import axios from 'axios'
import type { AxiosInstance } from 'axios'
import { toApiException } from './apiException'
import { hasPrivateAccess } from './privateAccess'

interface ApiClientOptions {
  baseURL: string
}

const XSRF_COOKIE_NAME = 'XSRF-TOKEN'
const XSRF_HEADER_NAME = 'X-XSRF-TOKEN'
const PRIVATE_HEADER_NAME = 'X-Velma-Private'

// axios reads the XSRF cookie in its own adapters; an explicit header keeps the
// contract visible to tests with a custom adapter and to same-origin requests
// built outside the browser adapters.
function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') {
    return undefined
  }

  const prefix = `${name}=`
  const entry = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))

  return entry === undefined ? undefined : decodeURIComponent(entry.slice(prefix.length))
}

// A failure becomes one ApiException in the response interceptor, so screens
// only ever handle the shared shape.
export function createApiClient({ baseURL }: ApiClientOptions): AxiosInstance {
  const client = axios.create({
    baseURL,
    withCredentials: true,
  })

  client.interceptors.request.use((config) => {
    const token = readCookie(XSRF_COOKIE_NAME)

    if (token !== undefined && token !== '') {
      config.headers.set(XSRF_HEADER_NAME, token)
    }

    if (hasPrivateAccess()) {
      config.headers.set(PRIVATE_HEADER_NAME, '1')
    }

    return config
  })
  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => Promise.reject(toResponseError(error)),
  )

  return client
}

// A cancelled request is not a failure the UI should report, so it keeps its
// original cancellation error; everything else becomes one ApiException.
function toResponseError(error: unknown): Error {
  if (axios.isCancel(error) && error instanceof Error) {
    return error
  }

  return toApiException(error)
}
