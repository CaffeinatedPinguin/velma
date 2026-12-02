import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { renderWithProviders } from '../../../test/providers'
import type { LanguageSectionProps } from '../model'
import { LanguageSection } from './LanguageSection'

function renderLanguage(overrides: Partial<LanguageSectionProps> = {}) {
  const onSelect = vi.fn()
  const onReset = vi.fn()
  const result = renderWithProviders(
    <LanguageSection
      selected={Language.PL}
      defaultLanguage={Language.PL}
      hasOwnChoice={false}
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

describe('LanguageSection options', () => {
  it('shows both languages with the active one checked', () => {
    renderLanguage()

    const polish = screen.getByRole('radio', { name: 'Polski' })
    const english = screen.getByRole('radio', { name: 'English' })
    expect(polish.getAttribute('aria-checked')).toBe('true')
    expect(english.getAttribute('aria-checked')).toBe('false')
    expect(screen.getByText('Domyślnie: język przeglądarki (Polski)')).toBeTruthy()
  })

  it('asks for the chosen language', () => {
    const { onSelect } = renderLanguage()

    fireEvent.click(screen.getByRole('radio', { name: 'English' }))

    expect(onSelect).toHaveBeenCalledWith(Language.EN)
  })
})

describe('LanguageSection reset', () => {
  it('offers the reset action only for a personal choice', () => {
    const withChoice = renderLanguage({ hasOwnChoice: true })

    fireEvent.click(screen.getByRole('button', { name: 'Przywróć domyślne' }))
    expect(withChoice.onReset).toHaveBeenCalledTimes(1)

    cleanup()
    renderLanguage()
    expect(screen.queryByRole('button', { name: 'Przywróć domyślne' })).toBeNull()
  })
})
