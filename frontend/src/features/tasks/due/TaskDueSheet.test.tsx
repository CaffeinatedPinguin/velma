import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { businessDateIn } from '../../../shared/date/businessDate'
import { Language } from '../../../shared/i18n/language'
import {
  dayButton,
  FROZEN_NOW,
  isDisabled,
  openDatePanel,
  openTimePanel,
  panelRadio,
  presetButtons,
  press,
  pressLast,
  renderDueSheet,
  useLanguage,
} from '../../../test/dueSheet'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

const AHEAD_ZONE = 'Pacific/Kiritimati'
const BEHIND_ZONE = 'Pacific/Midway'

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

describe('the due-date sheet "today" in the person zone', () => {
  it('uses a zone ahead of the process zone', () => {
    vi.setSystemTime(new Date('2026-12-05T23:30:00Z'))
    const { onConfirm } = renderDueSheet({ timeZone: AHEAD_ZONE })
    press('Dziś')
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({
      kind: 'singleDay',
      startDate: businessDateIn(AHEAD_ZONE),
    })
  })

  it('uses a zone behind the process zone', () => {
    vi.setSystemTime(new Date('2026-12-05T23:30:00Z'))
    const { onConfirm } = renderDueSheet({ timeZone: BEHIND_ZONE })
    press('Dziś')
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({
      kind: 'singleDay',
      startDate: businessDateIn(BEHIND_ZONE),
    })
  })
})

describe('the due-date sheet current value', () => {
  it('starts a new draft when the caller passes a new value', () => {
    const handle = renderDueSheet({
      value: { kind: 'singleDay', startDate: '2026-12-09' },
    })
    handle.rerender({ value: { kind: 'singleDay', startDate: '2026-12-10' } })
    press('Gotowe')

    expect(handle.onConfirm).toHaveBeenCalledWith({ kind: 'singleDay', startDate: '2026-12-10' })
  })
})

describe('the due-date sheet across viewports', () => {
  it('keeps the draft when the viewport changes from desktop to phone', () => {
    const { onConfirm } = renderDueSheet({ value: null })
    press('Dziś')
    viewport(PHONE_WIDTH)

    expect(isDisabled('Gotowe')).toBe(false)
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({ kind: 'singleDay', startDate: '2026-12-05' })
  })
})

describe('the due-date sheet client validation', () => {
  it('blocks confirmation and explains a time without a date', () => {
    renderDueSheet({ value: null })
    const timePanel = openTimePanel()
    fireEvent.click(within(timePanel).getByRole('button', { name: '09:00' }))
    pressLast('Gotowe')

    expect(screen.getByText('Wybierz datę dla ustawionej godziny.')).toBeDefined()
    expect(isDisabled('Gotowe')).toBe(true)
  })

  it('blocks a timed range whose end is before the start', () => {
    renderDueSheet({ value: null })
    press('Dziś')
    const timePanel = openTimePanel()
    fireEvent.click(panelRadio(timePanel, 'Zakres'))
    fireEvent.change(within(timePanel).getByLabelText('Początek'), {
      target: { value: '11:00' },
    })
    fireEvent.change(within(timePanel).getByLabelText('Koniec'), {
      target: { value: '09:00' },
    })
    pressLast('Gotowe')

    expect(screen.getByText('Koniec nie może być przed początkiem.')).toBeDefined()
  })

  it('blocks an incomplete date range in the date panel', () => {
    renderDueSheet({ value: null })
    const datePanel = openDatePanel()
    fireEvent.click(panelRadio(datePanel, 'Zakres dat'))
    pressLast('Gotowe')

    expect(screen.getByText('Wybierz początek i koniec zakresu.')).toBeDefined()
  })
})

describe('the due-date sheet all-day switch', () => {
  it('drops the time when the all-day switch turns on', () => {
    const { onConfirm } = renderDueSheet({
      value: { kind: 'point', startAt: '2026-12-09T09:00' },
    })
    fireEvent.click(screen.getByRole('switch', { name: 'Cały dzień' }))
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({ kind: 'singleDay', startDate: '2026-12-09' })
  })
})

describe('the due-date sheet server error', () => {
  it('allows a retry after the first edit and shows a new error again', () => {
    const handle = renderDueSheet({ fieldError: 'Harmonogram zadania jest nieprawidłowy.' })

    expect(screen.getByText('Harmonogram zadania jest nieprawidłowy.')).toBeDefined()
    expect(isDisabled('Gotowe')).toBe(true)

    press('Dziś')

    expect(screen.queryByText('Harmonogram zadania jest nieprawidłowy.')).toBeNull()
    expect(isDisabled('Gotowe')).toBe(false)
    press('Gotowe')
    expect(handle.onConfirm).toHaveBeenCalledWith({
      kind: 'singleDay',
      startDate: '2026-12-05',
    })

    handle.rerender({ fieldError: 'Nowy błąd harmonogramu.' })

    expect(screen.getByText('Nowy błąd harmonogramu.')).toBeDefined()
    expect(isDisabled('Gotowe')).toBe(true)
  })

  it('shows the same text again when the caller cleared and re-set the error', () => {
    const handle = renderDueSheet({ fieldError: 'Harmonogram zadania jest nieprawidłowy.' })
    press('Dziś')
    expect(isDisabled('Gotowe')).toBe(false)

    handle.rerender({ fieldError: undefined })
    handle.rerender({ fieldError: 'Harmonogram zadania jest nieprawidłowy.' })

    expect(screen.getByText('Harmonogram zadania jest nieprawidłowy.')).toBeDefined()
    expect(isDisabled('Gotowe')).toBe(true)
  })
})

describe('the due-date sheet draft across caller updates', () => {
  it('keeps the value and the edited draft when only the error changes', () => {
    const handle = renderDueSheet({
      value: { kind: 'singleDay', startDate: '2026-12-09' },
    })
    press('Jutro')

    handle.rerender({ fieldError: 'Harmonogram zadania jest nieprawidłowy.' })
    expect(screen.getByText('Harmonogram zadania jest nieprawidłowy.')).toBeDefined()

    handle.rerender({ fieldError: undefined })
    press('Gotowe')

    expect(handle.onConfirm).toHaveBeenCalledWith({ kind: 'singleDay', startDate: '2026-12-06' })
  })
})

describe('the due-date sheet presets', () => {
  it('gives every preset a touch-size button on the phone', () => {
    viewport(PHONE_WIDTH)
    renderDueSheet({ value: null })

    const buttons = presetButtons()
    expect(buttons).toHaveLength(4)
    for (const button of buttons) {
      expect(button.getAttribute('data-size')).toBe('sm')
    }
  })

  it('translates every preset button to English', async () => {
    await useLanguage(Language.EN)
    renderDueSheet({ value: null })

    expect(screen.getByRole('button', { name: 'Today' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Tomorrow' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'This weekend' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Next week' })).toBeDefined()
  })
})

describe('the active due-date preset', () => {
  it('marks the active preset with an accent border, not a check mark', () => {
    renderDueSheet({ value: { kind: 'singleDay', startDate: '2026-12-05' } })

    const active = screen.getByRole('button', { name: 'Dziś' })
    const inactive = screen.getByRole('button', { name: 'Jutro' })
    expect(active.getAttribute('aria-pressed')).toBe('true')
    expect(active.getAttribute('data-active')).toBe('true')
    expect(active.querySelector('svg')).toBeNull()
    expect(inactive.getAttribute('aria-pressed')).toBe('false')
    expect(inactive.getAttribute('data-active')).toBeNull()
  })

  it('moves to the next weekend when chosen on Sunday', () => {
    vi.setSystemTime(new Date('2026-12-06T12:00:00Z'))
    const { onConfirm } = renderDueSheet({ value: null })
    press('Ten weekend')

    expect(screen.getByRole('button', { name: 'Ten weekend' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({
      kind: 'dayRange',
      startDate: '2026-12-12',
      endDateExclusive: '2026-12-14',
    })
  })
})

describe('closing the due-date sheet', () => {
  it('has no close mark and asks before discarding a changed draft', () => {
    const { onClose } = renderDueSheet({ value: null })
    expect(screen.queryByRole('button', { name: 'Zamknij' })).toBeNull()
    press('Dziś')
    press('Anuluj')

    expect(screen.getByText('Odrzucić zmiany?')).toBeDefined()
    press('Odrzuć')

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('closes a clean draft without a confirmation', () => {
    const { onClose } = renderDueSheet({ value: null })
    press('Anuluj')

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Odrzucić zmiany?')).toBeNull()
  })
})

describe('the nested panel across viewports', () => {
  it('keeps an unsaved panel choice when the viewport changes', () => {
    const { onConfirm } = renderDueSheet({ value: null })
    const datePanel = openDatePanel()
    fireEvent.click(within(datePanel).getByRole('button', { name: '9 grudnia 2026' }))
    viewport(PHONE_WIDTH)

    pressLast('Gotowe')
    press('Gotowe')

    expect(onConfirm).toHaveBeenCalledWith({ kind: 'singleDay', startDate: '2026-12-09' })
  })

  it('selects a day from the panel after the viewport changes', () => {
    renderDueSheet({ value: null })
    openDatePanel()
    viewport(PHONE_WIDTH)
    fireEvent.click(dayButton('9 grudnia 2026'))

    expect(dayButton('9 grudnia 2026').hasAttribute('data-selected')).toBe(true)
  })
})
