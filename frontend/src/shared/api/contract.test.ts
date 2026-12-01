import { describe, expect, expectTypeOf, it } from 'vitest'
import { contract } from './generated/contract'
import { ErrorCode } from './generated/enums'
import type { PageResponse } from './generated/types'

const COMMON_ERROR_CODES = [
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.UNKNOWN_FIELD,
  ErrorCode.INVALID_SORT,
  ErrorCode.NOT_FOUND,
  ErrorCode.TOO_MANY_REQUESTS,
  ErrorCode.INTERNAL_ERROR,
]

describe('generated API contract', () => {
  it('starts without operations and grows only with the server contract', () => {
    expect(Object.keys(contract)).toEqual([])
  })
})

describe('generated error codes', () => {
  it('contains every common server error code with its wire value', () => {
    const values = Object.values(ErrorCode)

    for (const code of COMMON_ERROR_CODES) {
      expect(values).toContain(code)
    }
    expect(ErrorCode.VALIDATION_FAILED).toBe('validation_failed')
    expect(ErrorCode.UNKNOWN_FIELD).toBe('unknown_field')
    expect(ErrorCode.INVALID_SORT).toBe('invalid_sort')
    expect(ErrorCode.NOT_FOUND).toBe('not_found')
    expect(ErrorCode.TOO_MANY_REQUESTS).toBe('too_many_requests')
    expect(ErrorCode.INTERNAL_ERROR).toBe('internal_error')
  })
})

describe('generated page response', () => {
  it('exposes the page/size fields from the contract', () => {
    expectTypeOf<PageResponse>().toEqualTypeOf<{
      items: Record<string, unknown>[]
      page: number
      size: number
      totalElements: number
      totalPages: number
    }>()
  })
})
