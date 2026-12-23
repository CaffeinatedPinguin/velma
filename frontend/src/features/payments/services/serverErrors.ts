import { apiFieldErrors } from '../../../shared/api'
import { ServiceField } from './validation'

/** The form path of every pointer the service API answers with (`/provider/url` is `provider.url`). */
const FIELD_OF_PATH: Readonly<Record<string, ServiceField>> = {
  title: ServiceField.TITLE,
  description: ServiceField.DESCRIPTION,
  defaultAmount: ServiceField.AMOUNT,
  currency: ServiceField.CURRENCY,
  defaultMethodId: ServiceField.METHOD,
  'schedule.interval': ServiceField.INTERVAL,
  'schedule.anchor': ServiceField.ANCHOR,
  'provider.url': ServiceField.URL,
  'provider.login': ServiceField.LOGIN,
  'provider.customerNumber': ServiceField.CUSTOMER_NUMBER,
  'provider.phone': ServiceField.PHONE,
  'provider.recipient': ServiceField.RECIPIENT,
  'provider.accountNumber': ServiceField.ACCOUNT_NUMBER,
  'provider.transferTitle': ServiceField.TRANSFER_TITLE,
  tagIds: ServiceField.TAGS,
  endDate: ServiceField.END_DATE,
  'reminders.dueSoon.days': ServiceField.DUE_SOON_DAYS,
  'reminders.missingInvoice.days': ServiceField.MISSING_INVOICE_DAYS,
  'reminders.serviceEnd.days': ServiceField.SERVICE_END_DAYS,
}

/** The error codes the server put on fields of the form; a pointer the form has no field for is left out. */
export type ServerFieldErrors = Partial<Record<ServiceField, string>>

export function serverFieldErrors(error: unknown): ServerFieldErrors {
  const result: ServerFieldErrors = {}

  for (const [path, code] of Object.entries(apiFieldErrors(error))) {
    const field = FIELD_OF_PATH[path]

    if (field !== undefined) {
      result[field] = code
    }
  }

  return result
}
