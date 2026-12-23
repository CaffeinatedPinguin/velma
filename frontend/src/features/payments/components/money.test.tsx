import { cleanup, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../../app/i18n'
import { DEFAULT_LANGUAGE } from '../../../shared/i18n'
import { renderWithProviders } from '../../../test/providers'
import { sumByCurrency } from '../format/money'
import { MoneyText } from './MoneyText'
import { MoneyTotals } from './MoneyTotals'

beforeEach(async () => {
  await i18n.changeLanguage(DEFAULT_LANGUAGE)
})

afterEach(() => {
  cleanup()
})

describe('MoneyText', () => {
  it('shows the amount with its currency', () => {
    renderWithProviders(<MoneyText amount="186.40" currency="PLN" />)
    expect(screen.getByText(/186,40/).textContent).toContain('zł')
  })

  it('shows a text for an unknown amount, never zero', () => {
    renderWithProviders(<MoneyText amount={null} currency="PLN" />)
    expect(screen.getByText('kwota nieznana')).toBeTruthy()
    expect(screen.queryByText(/0,00/)).toBeNull()
  })
})

describe('MoneyTotals', () => {
  it('lists a sum per currency and marks the incomplete one', () => {
    const value = sumByCurrency([
      { amount: '320.00', currency: 'PLN' },
      { amount: '12.00', currency: 'EUR' },
      { amount: null, currency: 'EUR' },
    ])

    renderWithProviders(<MoneyTotals value={value} />)
    expect(screen.getByText(/320,00/).textContent).toContain('zł')
    expect(screen.getByText(/12,00/).textContent).toContain('€')
    expect(screen.getAllByText('suma niepełna: część kwot jest nieznana').length).toBeGreaterThan(0)
    expect(screen.getAllByText('+ ?')).toHaveLength(1)
  })

  it('says there are no amounts instead of showing zero', () => {
    renderWithProviders(<MoneyTotals value={sumByCurrency([])} />)
    expect(screen.getByText('brak kwot')).toBeTruthy()
  })
})
