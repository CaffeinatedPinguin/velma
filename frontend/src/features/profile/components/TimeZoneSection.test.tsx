import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { renderWithProviders } from '../../../test/providers'
import type { TimeZoneSectionProps } from '../model'
import { TimeZoneSection } from './TimeZoneSection'

function renderTimeZone(overrides: Partial<TimeZoneSectionProps> = {}) {
  const onSelect = vi.fn()
  const onReset = vi.fn()
  const result = renderWithProviders(
    <TimeZoneSection
      value="Europe/Warsaw"
      effectiveZone="Europe/Warsaw"
      source="DEFAULT"
      onSelect={onSelect}
      onReset={onReset}
      {...overrides}
    />,
  )
  return { ...result, onSelect, onReset }
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
})

describe('TimeZoneSection default value', () => {
  it('shows the effective zone and its default source', () => {
    renderTimeZone()

    const input = screen.getByLabelText('Strefa czasowa')
    expect((input as HTMLInputElement).value).toBe('Europe/Warsaw')
    expect(screen.getByText('Domyślnie: Europe/Warsaw')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Przywróć domyślne' })).toBeNull()
  })
})

describe('TimeZoneSection own value', () => {
  it('offers the reset action only when the person chose a zone', () => {
    const { onReset } = renderTimeZone({ source: 'PERSON' })

    expect(screen.queryByText('Domyślnie: Europe/Warsaw')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Przywróć domyślne' }))
    expect(onReset).toHaveBeenCalledTimes(1)
  })
})

describe('TimeZoneSection search', () => {
  it('reports the zone picked from the filtered list', () => {
    const { onSelect } = renderTimeZone()
    const input = screen.getByLabelText('Strefa czasowa')

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: 'Vienna' } })
    fireEvent.click(screen.getByRole('option', { name: 'Europe/Vienna' }))

    expect(onSelect).toHaveBeenCalledWith('Europe/Vienna')
    expect((input as HTMLInputElement).value).toBe('Europe/Vienna')
  })
})

describe('TimeZoneSection validation error', () => {
  it('shows the server error next to the field', () => {
    renderTimeZone({ error: 'Nieznana strefa czasowa. Wybierz z listy.' })

    expect(screen.getByText('Nieznana strefa czasowa. Wybierz z listy.')).toBeTruthy()
    expect(screen.getByLabelText('Strefa czasowa').getAttribute('aria-invalid')).toBe('true')
  })
})
