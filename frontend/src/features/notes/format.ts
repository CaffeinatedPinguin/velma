import { dayjs } from '../../shared/date/dayjs'

const NOTE_DATE_FORMAT = 'D MMM'

export function formatNoteDate(value: string, language: string): string {
  return dayjs(value).locale(language).format(NOTE_DATE_FORMAT)
}
