import type { TFunction } from 'i18next'
import type { ReactNode } from 'react'

/** A form error holds either an i18n key or plain text; both become one sentence. */
export function fieldErrorText(t: TFunction, error: ReactNode): string | undefined {
  if (typeof error !== 'string') {
    return undefined
  }

  return t(`tasks.error.${error}`, { defaultValue: error })
}

/**
 * The first schedule-field error, so the due sheet shows the server message. The
 * zone belongs to the schedule too: the API rejects one without a due date.
 */
export function dueFieldError(
  t: TFunction,
  errors: Readonly<Record<string, ReactNode>>,
): string | undefined {
  for (const key of ['startDate', 'endDateExclusive', 'startAt', 'endAt', 'zone']) {
    const message = fieldErrorText(t, errors[key])

    if (message !== undefined) {
      return message
    }
  }

  return undefined
}

/** One sentence per distinct field error, for the summary above the footer. */
export function errorMessages(t: TFunction, errors: Readonly<Record<string, ReactNode>>): string[] {
  const messages = new Set<string>()

  for (const error of Object.values(errors)) {
    const message = fieldErrorText(t, error)

    if (message !== undefined) {
      messages.add(message)
    }
  }

  return [...messages]
}
