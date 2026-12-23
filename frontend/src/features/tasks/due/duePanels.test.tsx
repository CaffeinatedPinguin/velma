import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Language } from '../../../shared/i18n/language'
import {
  dayButton,
  FROZEN_NOW,
  isDisabled,
  openDatePanel,
  openTimePanel,
  panelRadio,
  press,
  pressLast,
  pressSheet,
  renderDueSheet,
  sheetButton,
  useLanguage,
} from '../../../test/dueSheet'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

beforeEach(async () => {
  viewport(DESKTOP_WIDTH)
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(FROZEN_NOW))
  await useLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  viewport(DESKTOP_WIDTH)
})

describe('the due-date day shapes set through the panels', () => {
  it('sets a single day from the date panel', () => {
    const { onConfirm } = renderDueSheet({ value: null })
    const datePanel = openDatePanel()

    fireEvent.click(within(datePanel).getByRole('button', { name: '9 grudnia 2026' }))
    pressLast('Gotowe')
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({ kind: 'singleDay', startDate: '2026-12-09' })
  })

  it('sets a day range from the date panel', () => {
    const { onConfirm } = renderDueSheet({ value: null })
    const datePanel = openDatePanel()

    fireEvent.click(panelRadio(datePanel, 'Zakres dat'))
    fireEvent.click(within(datePanel).getByRole('button', { name: '8 grudnia 2026' }))
    fireEvent.click(within(datePanel).getByRole('button', { name: '11 grudnia 2026' }))
    pressLast('Gotowe')
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({
      kind: 'dayRange',
      startDate: '2026-12-08',
      endDateExclusive: '2026-12-12',
    })
  })
})

describe('the due-date time shapes set through the panels', () => {
  it('sets a point in time from the time panel', () => {
    const { onConfirm } = renderDueSheet({ value: null })

    press('Dziś')
    const timePanel = openTimePanel()

    fireEvent.click(within(timePanel).getByRole('button', { name: '09:00' }))
    pressLast('Gotowe')
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({ kind: 'point', startAt: '2026-12-05T09:00' })
  })

  it('sets a time range from the time panel', () => {
    const { onConfirm } = renderDueSheet({ value: null })

    press('Dziś')
    const timePanel = openTimePanel()

    fireEvent.click(panelRadio(timePanel, 'Zakres'))
    fireEvent.change(within(timePanel).getByLabelText('Początek'), {
      target: { value: '09:00' },
    })
    fireEvent.change(within(timePanel).getByLabelText('Koniec'), {
      target: { value: '11:00' },
    })
    pressLast('Gotowe')
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({
      kind: 'timeRange',
      startAt: '2026-12-05T09:00',
      endAt: '2026-12-05T11:00',
    })
  })
})

describe('the nested panel shell', () => {
  it('renders a region beside the sheet on the desktop', () => {
    renderDueSheet({ value: null })
    const panel = openDatePanel()

    expect(panel.getAttribute('role')).toBe('region')
    expect(screen.queryByRole('dialog', { name: 'Data' })).toBeNull()
    expect(screen.getByRole('button', { name: /^Data/ })).toBeDefined()
    expect(screen.getByRole('button', { name: /^Czas/ })).toBeDefined()
  })

  it('renders a bottom sheet on the phone', () => {
    viewport(PHONE_WIDTH)
    renderDueSheet({ value: null })
    fireEvent.click(screen.getByRole('button', { name: /^Data/ }))

    expect(screen.getByRole('dialog', { name: 'Data' })).toBeDefined()
    expect(screen.queryByRole('region', { name: 'Data' })).toBeNull()
  })
})

describe('the due-date calendar business date', () => {
  it('opens the month and marks the day in the person zone', () => {
    vi.setSystemTime(new Date('2026-11-30T12:00:00Z'))
    renderDueSheet({ value: null, timeZone: 'Pacific/Kiritimati' })
    openDatePanel()

    expect(screen.getByText('grudzień 2026')).toBeDefined()
    expect(dayButton('1 grudnia 2026').getAttribute('aria-current')).toBe('date')
    expect(dayButton('30 listopada 2026').getAttribute('aria-current')).toBeNull()
  })
})

describe('the time panel accessibility', () => {
  it('marks the chosen time for assistive technology, not only by colour', () => {
    renderDueSheet({ value: { kind: 'point', startAt: '2026-12-09T09:00' } })
    const timePanel = openTimePanel()

    expect(
      within(timePanel).getByRole('button', { name: '09:00' }).getAttribute('aria-pressed'),
    ).toBe('true')
    expect(
      within(timePanel).getByRole('button', { name: '12:00' }).getAttribute('aria-pressed'),
    ).toBe('false')
  })
})

describe('the time panel transitions', () => {
  it('opens a multi-day range in range mode and asks for the end time', () => {
    const value = {
      kind: 'dayRange',
      startDate: '2026-12-08',
      endDateExclusive: '2026-12-12',
    } as const
    const { onConfirm } = renderDueSheet({ value })

    fireEvent.click(screen.getByRole('switch', { name: 'Cały dzień' }))

    expect(screen.getByText('Wybierz godzinę końca.')).toBeDefined()
    expect(isDisabled('Gotowe')).toBe(true)

    const timePanel = openTimePanel()

    expect((panelRadio(timePanel, 'Zakres') as HTMLInputElement).checked).toBe(true)
    fireEvent.change(within(timePanel).getByLabelText('Koniec'), {
      target: { value: '11:00' },
    })
    pressLast('Gotowe')
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({
      kind: 'timeRange',
      startAt: '2026-12-08T09:00',
      endAt: '2026-12-11T11:00',
    })
  })
})

describe('the time panel error', () => {
  it('clears a panel error after the choice is corrected', () => {
    renderDueSheet({ value: null })
    const timePanel = openTimePanel()

    fireEvent.click(panelRadio(timePanel, 'Zakres'))
    pressLast('Gotowe')

    expect(screen.getByText('Wybierz początek i koniec zakresu.')).toBeDefined()

    fireEvent.change(within(timePanel).getByLabelText('Początek'), {
      target: { value: '09:00' },
    })

    expect(screen.queryByText('Wybierz początek i koniec zakresu.')).toBeNull()
  })

  it('clears a panel error when the panel is closed and reopened', () => {
    renderDueSheet({ value: null })
    const timePanel = openTimePanel()

    fireEvent.click(panelRadio(timePanel, 'Zakres'))
    pressLast('Gotowe')

    expect(screen.getByText('Wybierz początek i koniec zakresu.')).toBeDefined()

    pressLast('Anuluj')
    openTimePanel()

    expect(screen.queryByText('Wybierz początek i koniec zakresu.')).toBeNull()
  })
})

describe('the main sheet while the desktop panel is open', () => {
  it('waits with the main Done until the panel choice is applied', () => {
    const { onConfirm } = renderDueSheet({ value: null })
    const datePanel = openDatePanel()

    fireEvent.click(within(datePanel).getByRole('button', { name: '9 grudnia 2026' }))

    expect(sheetButton('Gotowe').hasAttribute('disabled')).toBe(true)
    const panelDone = within(datePanel).getByRole('button', { name: 'Gotowe' })

    expect(panelDone.hasAttribute('disabled')).toBe(false)

    pressLast('Gotowe')
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({ kind: 'singleDay', startDate: '2026-12-09' })
  })

  it('asks before discarding an unapplied panel choice from the main Cancel', () => {
    const { onClose } = renderDueSheet({ value: null })
    const datePanel = openDatePanel()

    fireEvent.click(within(datePanel).getByRole('button', { name: '9 grudnia 2026' }))

    pressSheet('Anuluj')

    expect(screen.getByText('Odrzucić zmiany?')).toBeDefined()
    press('Odrzuć')

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
