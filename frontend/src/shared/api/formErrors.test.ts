import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'
import { appConfig } from '../config'
import { ApiException, toApiException } from './apiException'
import { createApiClient } from './client'
import { applyApiException, apiFieldErrors, pointerToFormPath } from './formErrors'
import type { FieldErrorMessages } from './formErrors'
import { ErrorCode } from './generated/enums'
import { HttpStatus } from './httpStatus'

interface FakeForm {
  form: {
    getValues: () => object
    setErrors: (errors: FieldErrorMessages) => void
  }
  errors: FieldErrorMessages
}

function createForm(values: object): FakeForm {
  const state: FakeForm = {
    form: {
      getValues: () => values,
      setErrors: (errors) => {
        state.errors = errors
      },
    },
    errors: {},
  }
  return state
}

function clientFailingWith(data: unknown): ReturnType<typeof createApiClient> {
  const client = createApiClient({ baseURL: appConfig.apiBaseUrl })
  client.defaults.adapter = (config) =>
    Promise.reject(
      new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, undefined, {
        data,
        status: HttpStatus.BAD_REQUEST,
        statusText: 'Request failed',
        headers: new AxiosHeaders(),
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

describe('JSON Pointer form paths', () => {
  it('maps a pointer to the dotted path Mantine uses', () => {
    expect(pointerToFormPath('/name')).toBe('name')
    expect(pointerToFormPath('/items/0/title')).toBe('items.0.title')
  })

  it('decodes the RFC 6901 escapes before splitting', () => {
    expect(pointerToFormPath('/tags~1slug')).toBe('tags/slug')
    expect(pointerToFormPath('/a~0b')).toBe('a~b')
  })
})

describe('apiFieldErrors', () => {
  it('maps every field error to its form path and keeps the server code', () => {
    const error = new ApiException({
      status: HttpStatus.BAD_REQUEST,
      code: ErrorCode.VALIDATION_FAILED,
      errors: [
        { pointer: '/name', code: 'too_short', params: { min: 1 } },
        { pointer: '/tags/slug', code: 'invalid_slug', params: {} },
      ],
    })

    expect(apiFieldErrors(error)).toEqual({
      name: 'too_short',
      'tags.slug': 'invalid_slug',
    })
  })
})

describe('applyApiException field errors', () => {
  it('a 400 response puts a field pointer on that form field', async () => {
    // given a real axios failure carrying the server body
    const client = clientFailingWith({
      status: HttpStatus.BAD_REQUEST,
      code: ErrorCode.VALIDATION_FAILED,
      errors: [{ pointer: '/name', code: 'too_short', params: { min: 1 } }],
    })
    const failure = await failureOf(() => client.post('/tags', {}))
    const form = createForm({ name: '', slug: '' })

    // when
    const escaped = applyApiException(form.form, failure)

    // then the field carries the server code and no top-level message is left
    expect(escaped).toBeNull()
    expect(form.errors).toEqual({ name: 'too_short' })
  })

  it('only pointers that match a form field reach the fields', () => {
    // given an exception with one matching and one foreign pointer
    const error = new ApiException({
      status: HttpStatus.BAD_REQUEST,
      code: ErrorCode.VALIDATION_FAILED,
      errors: [
        { pointer: '/name', code: 'too_short', params: {} },
        { pointer: '/missing', code: 'unknown', params: {} },
      ],
    })
    const form = createForm({ name: '' })

    // when
    const escaped = applyApiException(form.form, error)

    // then
    expect(escaped).toBeNull()
    expect(form.errors).toEqual({ name: 'too_short' })
  })
})

describe('applyApiException unmatched errors', () => {
  it('returns the exception when no pointer matches a form field', () => {
    // given an exception whose pointers are all foreign
    const error = new ApiException({
      status: HttpStatus.BAD_REQUEST,
      code: ErrorCode.VALIDATION_FAILED,
      errors: [{ pointer: '/missing', code: 'unknown', params: {} }],
    })
    const form = createForm({ name: '' })

    // when
    const escaped = applyApiException(form.form, error)

    // then the caller still sees the error and the form is untouched
    expect(escaped).toBe(error)
    expect(form.errors).toEqual({})
  })

  it('normalises an unknown failure into an ApiException', () => {
    const escaped = applyApiException(createForm({ name: '' }).form, new Error('boom'))

    expect(escaped).toBeInstanceOf(ApiException)
    expect(escaped?.code).toBe(ErrorCode.INTERNAL_ERROR)
    expect(toApiException(escaped).status).toBeUndefined()
  })
})
