const DATE_TIME_FORMAT: Intl.DateTimeFormatOptions = {
  dateStyle: 'medium',
  timeStyle: 'short',
}

// Both session timestamps are absolute and always formatted in the person's
// zone passed as a prop (ADR 0008); the locale follows the interface language.
export function formatSessionTime(value: string, locale: string, timeZone: string): string {
  return new Intl.DateTimeFormat(locale, { ...DATE_TIME_FORMAT, timeZone }).format(new Date(value))
}
