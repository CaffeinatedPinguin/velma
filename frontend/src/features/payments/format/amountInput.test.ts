import { describe, expect, it } from 'vitest'
import { amountInputError, AmountError, AmountParseKind, parseAmountInput } from './amountInput'

describe('parseAmountInput', () => {
  it('reads an empty field as an unknown amount, not as zero', () => {
    expect(parseAmountInput('')).toEqual({ kind: AmountParseKind.UNKNOWN })
    expect(parseAmountInput('   ')).toEqual({ kind: AmountParseKind.UNKNOWN })
  })

  it('keeps a typed zero as a real amount', () => {
    expect(parseAmountInput('0')).toEqual({ kind: AmountParseKind.VALID, value: '0.00', minor: 0n })
    expect(parseAmountInput('0,00')).toMatchObject({ kind: AmountParseKind.VALID, value: '0.00' })
  })
})

describe('parseAmountInput valid input', () => {
  it.each([
    ['12,50', '12.50', 1250n],
    ['12.5', '12.50', 1250n],
    ['7', '7.00', 700n],
    ['0,05', '0.05', 5n],
    [',5', '0.50', 50n],
    ['2450', '2450.00', 245000n],
    ['9999999999,99', '9999999999.99', 999999999999n],
  ])('accepts %s', (raw, value, minor) => {
    expect(parseAmountInput(raw)).toEqual({ kind: AmountParseKind.VALID, value, minor })
  })
})

describe('parseAmountInput invalid input', () => {
  it.each([
    ['abc', AmountError.FORMAT],
    ['-5', AmountError.FORMAT],
    ['1,2,3', AmountError.FORMAT],
    ['1 000', AmountError.FORMAT],
    [',', AmountError.FORMAT],
    ['12,505', AmountError.DECIMALS],
    ['12.999', AmountError.DECIMALS],
    ['10000000000', AmountError.TOO_LARGE],
  ])('rejects %s', (raw, error) => {
    expect(parseAmountInput(raw)).toEqual({ kind: AmountParseKind.INVALID, error })
    expect(amountInputError(raw)).toBe(error)
  })

  it('has no error for an empty or a valid field', () => {
    expect(amountInputError('')).toBeNull()
    expect(amountInputError('1,00')).toBeNull()
  })
})
