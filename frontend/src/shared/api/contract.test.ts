import { describe, expect, expectTypeOf, it } from 'vitest'
import { ErrorCode } from './generated/enums'
import type { ApiException as ContractApiException } from './generated/types'

const COMMON_ERROR_CODES = [
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.UNKNOWN_FIELD,
  ErrorCode.INVALID_SORT,
  ErrorCode.NOT_FOUND,
  ErrorCode.TOO_MANY_REQUESTS,
  ErrorCode.INTERNAL_ERROR,
]

describe('generated error codes', () => {
  it('contains every common server error code', () => {
    const values = Object.values(ErrorCode)

    for (const code of COMMON_ERROR_CODES) {
      expect(values).toContain(code)
    }
  })
})

describe('generated exception types', () => {
  it('compiles the contract ApiException fields', () => {
    expectTypeOf<ContractApiException>().toExtend<{
      status: number
      code: ErrorCode
      errors: { pointer: string; code: string; params: Record<string, unknown> }[]
    }>()
  })
})
