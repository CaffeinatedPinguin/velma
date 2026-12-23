import { AmountParseKind, parseAmountInput } from '../format/amountInput'
import {
  NEW_PAYMENT_SERVICE_REQUEST_DESCRIPTION_MAX_LENGTH,
  NEW_PAYMENT_SERVICE_REQUEST_TITLE_MAX_LENGTH,
} from '../../../shared/api/generated/limits'
import { ReminderMode, ServiceTab } from './model'
import type { ReminderDraft, ServiceDraft } from './model'

/** Every field a rule or the server can point at. */
export const ServiceField = {
  TITLE: 'title',
  DESCRIPTION: 'description',
  AMOUNT: 'amount',
  CURRENCY: 'currency',
  METHOD: 'methodId',
  INTERVAL: 'interval',
  ANCHOR: 'anchor',
  URL: 'url',
  LOGIN: 'login',
  CUSTOMER_NUMBER: 'customerNumber',
  PHONE: 'phone',
  RECIPIENT: 'recipient',
  ACCOUNT_NUMBER: 'accountNumber',
  TRANSFER_TITLE: 'transferTitle',
  TAGS: 'tagIds',
  END_DATE: 'endDate',
  DUE_SOON_DAYS: 'dueSoonDays',
  MISSING_INVOICE_DAYS: 'missingInvoiceDays',
  SERVICE_END_DAYS: 'serviceEndDays',
} as const
export type ServiceField = (typeof ServiceField)[keyof typeof ServiceField]

/** The i18n key of a client rule's message (under `payments.services.validation`). */
export const ServiceRule = {
  TITLE: 'title',
  TOO_LONG: 'tooLong',
  AMOUNT_FORMAT: 'amountFormat',
  AMOUNT_DECIMALS: 'amountDecimals',
  AMOUNT_TOO_LARGE: 'amountTooLarge',
  CURRENCY_REQUIRED: 'currencyRequired',
  CURRENCY_FORMAT: 'currencyFormat',
  INTERVAL: 'interval',
  DATE: 'date',
  URL: 'url',
  END_DATE_REQUIRED: 'endDateRequired',
  END_BEFORE_START: 'endBeforeStart',
  DAYS: 'days',
} as const
export type ServiceRule = (typeof ServiceRule)[keyof typeof ServiceRule]

export type ServiceErrors = Partial<Record<ServiceField, ServiceRule | undefined>>

const TAB_OF_FIELD: Readonly<Record<ServiceField, ServiceTab>> = {
  [ServiceField.TITLE]: ServiceTab.DATA,
  [ServiceField.DESCRIPTION]: ServiceTab.DATA,
  [ServiceField.AMOUNT]: ServiceTab.DATA,
  [ServiceField.CURRENCY]: ServiceTab.DATA,
  [ServiceField.METHOD]: ServiceTab.DATA,
  [ServiceField.INTERVAL]: ServiceTab.DATA,
  [ServiceField.ANCHOR]: ServiceTab.DATA,
  [ServiceField.URL]: ServiceTab.PROVIDER,
  [ServiceField.LOGIN]: ServiceTab.PROVIDER,
  [ServiceField.CUSTOMER_NUMBER]: ServiceTab.PROVIDER,
  [ServiceField.PHONE]: ServiceTab.PROVIDER,
  [ServiceField.RECIPIENT]: ServiceTab.PROVIDER,
  [ServiceField.ACCOUNT_NUMBER]: ServiceTab.PROVIDER,
  [ServiceField.TRANSFER_TITLE]: ServiceTab.PROVIDER,
  [ServiceField.TAGS]: ServiceTab.MORE,
  [ServiceField.END_DATE]: ServiceTab.MORE,
  [ServiceField.DUE_SOON_DAYS]: ServiceTab.MORE,
  [ServiceField.MISSING_INVOICE_DAYS]: ServiceTab.MORE,
  [ServiceField.SERVICE_END_DAYS]: ServiceTab.MORE,
}

/** The tabs of the form in order; the first one with an error opens after a failed save. */
export const FORM_TABS = [ServiceTab.DATA, ServiceTab.PROVIDER, ServiceTab.MORE] as const

export function tabOfField(field: ServiceField): ServiceTab {
  return TAB_OF_FIELD[field]
}

/** The number of fields with an error in each tab. */
export function errorCounts(fields: Iterable<ServiceField>): Readonly<Record<string, number>> {
  const counts: Record<string, number> = {}
  for (const field of fields) {
    const tab = TAB_OF_FIELD[field]
    counts[tab] = (counts[tab] ?? 0) + 1
  }
  return counts
}

/** The first tab (in form order) that has an error, or null. */
export function firstTabWithError(fields: Iterable<ServiceField>): ServiceTab | null {
  const counts = errorCounts(fields)
  return FORM_TABS.find((tab) => (counts[tab] ?? 0) > 0) ?? null
}

/** Longest text of each provider field; the server rejects a longer one. */
export const PROVIDER_LIMITS = {
  [ServiceField.URL]: 2048,
  [ServiceField.LOGIN]: 255,
  [ServiceField.CUSTOMER_NUMBER]: 120,
  [ServiceField.PHONE]: 50,
  [ServiceField.RECIPIENT]: 255,
  [ServiceField.ACCOUNT_NUMBER]: 64,
  [ServiceField.TRANSFER_TITLE]: 255,
} as const

const INTERVAL_MAX = 1000
const REMINDER_DAYS_MAX = 365
const CURRENCY_PATTERN = /^[A-Z]{3}$/
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const YEAR_MIN = 1900
const YEAR_MAX = 2999
const WEB_PROTOCOLS = new Set(['http:', 'https:'])

/** Whether a text is a calendar date `YYYY-MM-DD` in the years the server supports. */
export function isSupportedDate(text: string): boolean {
  const match = DATE_PATTERN.exec(text)
  if (match === null) {
    return false
  }
  const year = Number(match[1])
  return year >= YEAR_MIN && year <= YEAR_MAX && !Number.isNaN(Date.parse(text))
}

/** Whether the text is an absolute http or https address with a host. */
export function isWebAddress(text: string): boolean {
  try {
    const url = new URL(text)
    return WEB_PROTOCOLS.has(url.protocol) && url.hostname !== ''
  } catch {
    return false
  }
}

function longerThan(text: string, limit: number): boolean {
  return text.trim().length > limit
}

function titleRule(draft: ServiceDraft): ServiceRule | undefined {
  const length = draft.title.trim().length
  return length < 1 || length > NEW_PAYMENT_SERVICE_REQUEST_TITLE_MAX_LENGTH
    ? ServiceRule.TITLE
    : undefined
}

function amountRule(draft: ServiceDraft): ServiceRule | undefined {
  const parsed = parseAmountInput(draft.amount)
  if (parsed.kind !== AmountParseKind.INVALID) {
    return undefined
  }
  const rules = {
    format: ServiceRule.AMOUNT_FORMAT,
    decimals: ServiceRule.AMOUNT_DECIMALS,
    tooLarge: ServiceRule.AMOUNT_TOO_LARGE,
  } as const
  return rules[parsed.error]
}

function currencyRule(draft: ServiceDraft): ServiceRule | undefined {
  const currency = draft.currency.trim()
  const hasAmount = parseAmountInput(draft.amount).kind === AmountParseKind.VALID
  if (currency === '') {
    return hasAmount ? ServiceRule.CURRENCY_REQUIRED : undefined
  }
  return CURRENCY_PATTERN.test(currency) ? undefined : ServiceRule.CURRENCY_FORMAT
}

function daysRule(reminder: ReminderDraft): ServiceRule | undefined {
  if (reminder.mode !== ReminderMode.CUSTOM) {
    return undefined
  }
  const days = Number(reminder.days)
  const valid = /^\d{1,3}$/.test(reminder.days.trim()) && days <= REMINDER_DAYS_MAX
  return valid ? undefined : ServiceRule.DAYS
}

function endDateRule(draft: ServiceDraft, rhythmWritten: boolean): ServiceRule | undefined {
  if (draft.endDate === '') {
    return draft.autoRenew ? undefined : ServiceRule.END_DATE_REQUIRED
  }
  if (!isSupportedDate(draft.endDate)) {
    return ServiceRule.DATE
  }
  return rhythmWritten && draft.endDate < draft.anchor ? ServiceRule.END_BEFORE_START : undefined
}

function rhythmRules(draft: ServiceDraft): ServiceErrors {
  const interval = Number(draft.interval)
  const intervalValid =
    /^\d+$/.test(draft.interval.trim()) && interval >= 1 && interval <= INTERVAL_MAX
  return {
    [ServiceField.INTERVAL]: intervalValid ? undefined : ServiceRule.INTERVAL,
    [ServiceField.ANCHOR]: isSupportedDate(draft.anchor) ? undefined : ServiceRule.DATE,
  }
}

function providerRules(draft: ServiceDraft): ServiceErrors {
  const errors: ServiceErrors = {}
  for (const [field, limit] of Object.entries(PROVIDER_LIMITS)) {
    const key = field as keyof typeof PROVIDER_LIMITS
    if (longerThan(draft[key], limit)) {
      errors[key] = ServiceRule.TOO_LONG
    }
  }
  const url = draft.url.trim()
  if (url !== '' && !isWebAddress(url)) {
    errors[ServiceField.URL] = ServiceRule.URL
  }
  return errors
}

function without(errors: ServiceErrors): ServiceErrors {
  return Object.fromEntries(Object.entries(errors).filter(([, rule]) => rule !== undefined))
}

/**
 * The rules the form can check itself. `rhythmWritten` is true for a new service
 * and a renewal, the only forms that send the rhythm.
 */
export function validateDraft(draft: ServiceDraft, rhythmWritten: boolean): ServiceErrors {
  return without({
    [ServiceField.TITLE]: titleRule(draft),
    [ServiceField.DESCRIPTION]: longerThan(
      draft.description,
      NEW_PAYMENT_SERVICE_REQUEST_DESCRIPTION_MAX_LENGTH,
    )
      ? ServiceRule.TOO_LONG
      : undefined,
    [ServiceField.AMOUNT]: amountRule(draft),
    [ServiceField.CURRENCY]: currencyRule(draft),
    ...(rhythmWritten ? rhythmRules(draft) : {}),
    ...providerRules(draft),
    [ServiceField.END_DATE]: endDateRule(draft, rhythmWritten),
    [ServiceField.DUE_SOON_DAYS]: daysRule(draft.dueSoon),
    [ServiceField.MISSING_INVOICE_DAYS]: daysRule(draft.missingInvoice),
    [ServiceField.SERVICE_END_DAYS]: daysRule(draft.serviceEnd),
  })
}
