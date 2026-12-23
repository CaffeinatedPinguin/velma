import { describe, expect, it } from 'vitest'
import {
  draftFromMethod,
  EMPTY_METHOD_DRAFT,
  expiryInput,
  isMethodDraftDirty,
  isMethodDraftValid,
  lastFourInput,
  parseExpiry,
  PaymentMethodType,
  ReminderMode,
  toMethodRequest,
  validateMethodDraft,
} from './model'
import type { MethodDraft } from './model'

function draft(overrides: Partial<MethodDraft>): MethodDraft {
  return { ...EMPTY_METHOD_DRAFT, name: 'Main', ...overrides }
}

describe('the typed fields', () => {
  it('keeps only digits of the last four, at most four', () => {
    expect(lastFourInput('12a4')).toBe('124')
    expect(lastFourInput('4242 4242 4242 4242')).toBe('4242')
    expect(lastFourInput('abcd')).toBe('')
  })

  it('keeps digits and slashes of the expiry, at most MM/YYYY', () => {
    expect(expiryInput('01/2027x')).toBe('01/2027')
    expect(expiryInput('01-2027')).toBe('012027')
    expect(expiryInput('01/20271')).toBe('01/2027')
  })

  it('parses the expiry only for a real month and a four-digit year', () => {
    expect(parseExpiry('01/2027')).toEqual({ month: 1, year: 2027 })
    expect(parseExpiry('1/2027')).toEqual({ month: 1, year: 2027 })
    expect(parseExpiry('13/2027')).toBeNull()
    expect(parseExpiry('00/2027')).toBeNull()
    expect(parseExpiry('01/27')).toBeNull()
    expect(parseExpiry('01/1999')).toBeNull()
  })
})

describe('validation', () => {
  it('needs a name of 1 to 120 characters after trimming', () => {
    expect(validateMethodDraft(draft({ name: '   ' })).name).toBe('name')
    expect(validateMethodDraft(draft({ name: 'x'.repeat(121) })).name).toBe('name')
    expect(validateMethodDraft(draft({ name: ' x ' })).name).toBeNull()
  })

  it('wants exactly four digits when a card has any', () => {
    expect(validateMethodDraft(draft({ lastFour: '124' })).lastFour).toBe('lastFour')
    expect(validateMethodDraft(draft({ lastFour: '1234' })).lastFour).toBeNull()
    expect(validateMethodDraft(draft({ lastFour: '' })).lastFour).toBeNull()
  })

  it('checks the e-mail of a PayPal method only', () => {
    const paypal = draft({ type: PaymentMethodType.PAYPAL, paypalEmail: 'nobody' })

    expect(validateMethodDraft(paypal).paypalEmail).toBe('email')
    expect(validateMethodDraft({ ...paypal, paypalEmail: 'a@example.com' }).paypalEmail).toBeNull()
    expect(validateMethodDraft({ ...paypal, type: PaymentMethodType.CASH }).paypalEmail).toBeNull()
  })

  it('checks the own reminder days from 0 to 365, 0 included', () => {
    const own = draft({ reminderMode: ReminderMode.CUSTOM })

    expect(validateMethodDraft({ ...own, reminderDays: '0' }).reminderDays).toBeNull()
    expect(validateMethodDraft({ ...own, reminderDays: '365' }).reminderDays).toBeNull()
    expect(validateMethodDraft({ ...own, reminderDays: '366' }).reminderDays).toBe('days')
    expect(validateMethodDraft({ ...own, reminderDays: '' }).reminderDays).toBe('days')
    const inherit = { ...own, reminderMode: ReminderMode.INHERIT, reminderDays: '999' }

    expect(isMethodDraftValid(validateMethodDraft(inherit))).toBe(true)
  })
})

describe('the request', () => {
  it('sends the fields of a card, with the expiry and an own reminder', () => {
    const request = toMethodRequest(
      draft({
        name: ' Main ',
        lastFour: '4242',
        expiry: '1/2027',
        reminderMode: ReminderMode.CUSTOM,
        reminderDays: '0',
      }),
    )

    expect(request).toEqual({
      type: 'CARD',
      name: 'Main',
      lastFour: '4242',
      expiryMonth: 1,
      expiryYear: 2027,
      singleUse: false,
      expiryReminderMode: 'CUSTOM',
      expiryReminderDays: 0,
    })
  })
})

describe('the request of a single-use card and of the other kinds', () => {
  it('sends no reminder and no days for a single-use card or for the inherited mode', () => {
    expect(toMethodRequest(draft({ singleUse: true, reminderMode: ReminderMode.OFF }))).toEqual({
      type: 'CARD',
      name: 'Main',
      singleUse: true,
    })
    expect(toMethodRequest(draft({ reminderDays: '9' }))).toEqual({
      type: 'CARD',
      name: 'Main',
      singleUse: false,
      expiryReminderMode: 'INHERIT',
    })
  })

  it('sends only the field of the chosen kind, even when others were typed before', () => {
    const typed = draft({ lastFour: '4242', bankName: 'Bank', paypalEmail: 'a@example.com' })

    expect(toMethodRequest({ ...typed, type: PaymentMethodType.BANK_ACCOUNT })).toEqual({
      type: 'BANK_ACCOUNT',
      name: 'Main',
      bankName: 'Bank',
    })
    expect(toMethodRequest({ ...typed, type: PaymentMethodType.PAYPAL })).toEqual({
      type: 'PAYPAL',
      name: 'Main',
      paypalEmail: 'a@example.com',
    })
    expect(toMethodRequest({ ...typed, type: PaymentMethodType.CASH })).toEqual({
      type: 'CASH',
      name: 'Main',
    })
  })
})

describe('the draft of a stored method', () => {
  it('shows the expiry as MM/YYYY and is clean until something changes', () => {
    const stored = draftFromMethod({
      id: 'm',
      type: 'CARD',
      name: 'Main',
      retired: false,
      singleUse: false,
      defaultServiceCount: 0,
      identityLocked: false,
      lastFour: '4242',
      expiryMonth: 3,
      expiryYear: 2027,
      expiryReminderMode: 'CUSTOM',
      expiryReminderDays: 14,
    })

    expect(stored.expiry).toBe('03/2027')
    expect(stored.reminderDays).toBe('14')
    expect(isMethodDraftDirty(stored, stored)).toBe(false)
    expect(isMethodDraftDirty({ ...stored, name: 'Other' }, stored)).toBe(true)
  })
})
