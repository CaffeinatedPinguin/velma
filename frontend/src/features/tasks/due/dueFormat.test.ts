import { describe, expect, it } from 'vitest'
import { formatDueDate, formatDueDateRange, formatListTaskDue, formatTaskDue } from './dueFormat'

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

describe('the due text of a task row on the group day', () => {
  const today = '2026-12-07'

  it('hides a whole-day date only on the group day', () => {
    expect(formatTaskDue({ startDate: today, endDateExclusive: '2026-12-08' }, today, 'pl')).toBe(
      null,
    )
    expect(
      formatTaskDue(
        { startDate: today, endDateExclusive: '2026-12-08', overdue: true },
        today,
        'pl',
      ),
    ).toBe('Pon, 7 gru')
    expect(
      formatTaskDue({ startDate: '2026-12-05', endDateExclusive: '2026-12-06' }, today, 'pl'),
    ).toBe('Przedwczoraj')
  })

  it('keeps a multi-day range as before', () => {
    expect(
      formatTaskDue({ startDate: '2026-12-06', endDateExclusive: '2026-12-08' }, today, 'pl'),
    ).toBe('6–7 gru')
  })

  it('never hides the date where no day heading names it (a list)', () => {
    expect(
      formatListTaskDue({ startDate: today, endDateExclusive: '2026-12-08' }, today, 'pl'),
    ).toBe('Pon, 7 gru')
    expect(
      formatListTaskDue({ startDate: today, endDateExclusive: '2026-12-08' }, today, 'en'),
    ).toBe('Mon, 7 Dec')
    expect(
      formatListTaskDue({ startDate: '2026-12-06', endDateExclusive: '2026-12-08' }, today, 'pl'),
    ).toBe('6–7 gru')
  })
})

describe('a time the server sends with seconds', () => {
  it('shows hours and minutes only', () => {
    const today = '2026-12-07'

    expect(formatTaskDue({ startAt: `${today}T14:30:00` }, today, 'pl')).toBe('14:30')
    expect(
      formatTaskDue({ startAt: `${today}T14:30:00`, endAt: `${today}T16:00:00` }, today, 'pl'),
    ).toBe('14:30–16:00')
  })
})
