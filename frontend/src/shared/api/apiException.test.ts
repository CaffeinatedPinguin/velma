import { AxiosError, AxiosHeaders } from 'axios'
import type { AxiosInstance } from 'axios'
import { describe, expect, it } from 'vitest'
import { appConfig } from '../config'
import { ApiException, isNotFoundException, isUnauthorizedException } from './apiException'
import { createApiClient } from './client'
import { ErrorCode } from './generated/enums'
import { HttpStatus } from './httpStatus'

interface MockResponse {
  status: number
  data?: unknown
  headers?: Record<string, string>
}

function clientFailingWith(response: MockResponse): AxiosInstance {
  const client = createApiClient({ baseURL: appConfig.apiBaseUrl })
  client.defaults.adapter = (config) =>
    Promise.reject(
      new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, undefined, {
        data: response.data,
        status: response.status,
        statusText: 'Request failed',
        headers: new AxiosHeaders(response.headers ?? {}),
        config,
      }),
    )
  return client
}

async function failureOf(request: () => Promise<unknown>): Promise<unknown> {
  try {
    await request()
  } catch (error) {
    return error
  }
  throw new Error('The request was expected to fail')
}

function expectApiException(value: unknown): ApiException {
  if (!(value instanceof ApiException)) {
    throw new Error('Expected an ApiException')
  }
  return value
}

describe('response body mapping', () => {
  it('keeps the code, the field errors and the status of a validation response', async () => {
    const client = clientFailingWith({
      status: HttpStatus.BAD_REQUEST,
      data: {
        status: HttpStatus.BAD_REQUEST,
        detail: 'The request is invalid.',
        code: ErrorCode.VALIDATION_FAILED,
        errors: [{ pointer: '/name', code: 'size', params: { min: 1, max: 100 } }],
      },
    })

    const error = expectApiException(await failureOf(() => client.get('/notes')))

    expect(error.status).toBe(HttpStatus.BAD_REQUEST)
    expect(error.code).toBe(ErrorCode.VALIDATION_FAILED)
    expect(error.detail).toBe('The request is invalid.')
    expect(error.errors[0]?.pointer).toBe('/name')
    expect(error.errors[0]?.params).toEqual({ min: 1, max: 100 })
  })

  it('keeps the status of a 404 response and recognises it as not found', async () => {
    const client = clientFailingWith({
      status: HttpStatus.NOT_FOUND,
      data: { code: ErrorCode.NOT_FOUND, detail: 'No such note' },
    })

    const failure = await failureOf(() => client.get('/notes/missing'))
    const error = expectApiException(failure)

    expect(isNotFoundException(failure)).toBe(true)
    expect(error.status).toBe(HttpStatus.NOT_FOUND)
    expect(error.code).toBe(ErrorCode.NOT_FOUND)
  })
})

describe('response status mapping', () => {
  it('keeps the Retry-After seconds of a 429 response', async () => {
    const client = clientFailingWith({
      status: HttpStatus.TOO_MANY_REQUESTS,
      data: { code: ErrorCode.TOO_MANY_REQUESTS },
      headers: { 'retry-after': '7' },
    })

    const error = expectApiException(await failureOf(() => client.get('/notes')))

    expect(error.status).toBe(HttpStatus.TOO_MANY_REQUESTS)
    expect(error.retryAfter).toBe(7)
    expect(error.params).toEqual({ seconds: 7 })
  })

  it('maps a response without a body to internal error with its status', async () => {
    const client = clientFailingWith({ status: HttpStatus.INTERNAL_ERROR })

    const error = expectApiException(await failureOf(() => client.get('/notes')))

    expect(error.status).toBe(HttpStatus.INTERNAL_ERROR)
    expect(error.code).toBe(ErrorCode.INTERNAL_ERROR)
    expect(error.errors).toEqual([])
  })
})

describe('response body fallbacks', () => {
  it('maps a non-JSON response to internal error with its status', async () => {
    const client = clientFailingWith({ status: 502, data: '<html>bad gateway</html>' })

    const error = expectApiException(await failureOf(() => client.get('/notes')))

    expect(error.status).toBe(502)
    expect(error.code).toBe(ErrorCode.INTERNAL_ERROR)
    expect(error.detail).toBeUndefined()
  })

  it('an unknown server code becomes the internal error code', async () => {
    const client = clientFailingWith({
      status: HttpStatus.BAD_REQUEST,
      data: { code: 'future_code' },
    })

    const error = expectApiException(await failureOf(() => client.get('/notes')))

    expect(error.code).toBe(ErrorCode.INTERNAL_ERROR)
  })
})

describe('response classification', () => {
  it('an unauthorized status is still recognised', async () => {
    const client = clientFailingWith({
      status: HttpStatus.UNAUTHORIZED,
      data: { code: ErrorCode.UNAUTHENTICATED },
    })

    const failure = await failureOf(() => client.get('/me'))

    expect(isUnauthorizedException(failure)).toBe(true)
    expect(expectApiException(failure).code).toBe(ErrorCode.UNAUTHENTICATED)
  })
})
