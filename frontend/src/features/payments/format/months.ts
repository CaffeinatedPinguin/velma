const YEAR_MONTH = /^(\d{4})-(\d{2})$/
const MONTHS_PER_YEAR = 12
const FIRST_MONTH_OF_YEAR = 1
const YEAR_DIGITS = 4
const MONTH_DIGITS = 2

function parts(month: string): { year: number; index: number } | null {
  const match = YEAR_MONTH.exec(month)

  if (match === null) {
    return null
  }

  return { year: Number(match[1]), index: Number(match[2]) - FIRST_MONTH_OF_YEAR }
}

function format(year: number, index: number): string {
  return `${String(year).padStart(YEAR_DIGITS, '0')}-${String(index + FIRST_MONTH_OF_YEAR).padStart(MONTH_DIGITS, '0')}`
}

/** The month (`YYYY-MM`) of a calendar date (`YYYY-MM-DD`). */
export function monthOfDate(date: string): string {
  return date.slice(0, 'YYYY-MM'.length)
}

/** The month `count` months after (or before, when negative) `month`; both are `YYYY-MM`. */
export function addMonths(month: string, count: number): string {
  const found = parts(month)

  if (found === null) {
    return month
  }

  const total = found.year * MONTHS_PER_YEAR + found.index + count

  return format(
    Math.floor(total / MONTHS_PER_YEAR),
    ((total % MONTHS_PER_YEAR) + MONTHS_PER_YEAR) % MONTHS_PER_YEAR,
  )
}

function dateOf(month: string): Date | null {
  const found = parts(month)

  return found === null ? null : new Date(Date.UTC(found.year, found.index, 1))
}

function capitalized(text: string): string {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1)
}

/** "Styczeń 2027" (the nominative, as a title) in the language of the screen. */
export function monthTitle(month: string, language: string): string {
  const date = dateOf(month)

  if (date === null) {
    return month
  }

  return capitalized(
    new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
      date,
    ),
  )
}

/** "Grudzień": the month name alone. */
export function monthName(month: string, language: string): string {
  const date = dateOf(month)

  if (date === null) {
    return month
  }

  return capitalized(
    new Intl.DateTimeFormat(language, { month: 'long', timeZone: 'UTC' }).format(date),
  )
}

/** "Lip": the short month name for a column head. */
export function monthShort(month: string, language: string): string {
  const date = dateOf(month)

  if (date === null) {
    return month
  }

  return capitalized(
    new Intl.DateTimeFormat(language, { month: 'short', timeZone: 'UTC' })
      .format(date)
      .replace(/\.$/, ''),
  )
}

/** "Lip – Gru 2026", or with both years when the window crosses a year. */
export function monthRange(first: string, last: string, language: string): string {
  const start = dateOf(first)
  const end = dateOf(last)

  if (start === null || end === null) {
    return `${first} – ${last}`
  }

  const short = (date: Date, withYear: boolean): string =>
    capitalized(
      new Intl.DateTimeFormat(language, {
        month: 'short',
        ...(withYear ? { year: 'numeric' as const } : {}),
        timeZone: 'UTC',
      })
        .format(date)
        .replace(/\.(?=\s|$)/, ''),
    )
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear()

  return `${short(start, !sameYear)} – ${short(end, true)}`
}
