import { describe, expect, it } from 'vitest'
import { formatDueDate, formatDueDateRange } from './dueFormat'

describe('the due-date tile formats', () => {
  it('shows the weekday and one month for a single day', () => {
    expect(formatDueDate('2026-12-09', 'pl')).toBe('Śr, 9 gru')
    expect(formatDueDate('2026-12-09', 'en')).toBe('Wed, 9 Dec')
  })

  it('writes the month once for a range inside one month', () => {
    expect(formatDueDateRange('2026-12-08', '2026-12-11', 'pl')).toBe('8–11 gru')
    expect(formatDueDateRange('2026-12-08', '2026-12-11', 'en')).toBe('8–11 Dec')
  })

  it('writes both months when the range crosses a month', () => {
    expect(formatDueDateRange('2026-12-30', '2027-01-02', 'pl')).toBe('30 gru–2 sty')
    expect(formatDueDateRange('2026-12-30', '2027-01-02', 'en')).toBe('30 Dec–2 Jan')
  })
})
