import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { renderWithProviders } from '../../../test/providers'
import { LoggedOutReason } from '../model'
import { LoggedOutView } from './LoggedOutView'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
})

describe('LoggedOutView', () => {
  it('says the session ended on this device', () => {
    const onLogin = vi.fn()

    renderWithProviders(<LoggedOutView reason={LoggedOutReason.THIS_DEVICE} onLogin={onLogin} />)

    expect(screen.getByRole('heading', { name: 'Wylogowano' })).toBeTruthy()
    expect(screen.getByText('Sesja na tym urządzeniu została zakończona.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj ponownie' }))
    expect(onLogin).toHaveBeenCalledTimes(1)
  })

  it('says the session was ended from another device', () => {
    renderWithProviders(<LoggedOutView reason={LoggedOutReason.OTHER_DEVICE} onLogin={vi.fn()} />)

    expect(
      screen.getByText(
        'Ta sesja została zakończona z innego urządzenia. Zaloguj się ponownie, aby kontynuować.',
      ),
    ).toBeTruthy()
  })
})

describe('LoggedOutView translation and touch targets', () => {
  it('renders English texts after the language changes', async () => {
    await i18n.changeLanguage(Language.EN)
    renderWithProviders(<LoggedOutView reason={LoggedOutReason.THIS_DEVICE} onLogin={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'Signed out' })).toBeTruthy()
    expect(screen.getByText('The session on this device has ended.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign in again' })).toBeTruthy()
  })

  it('renders the other-device variant in English', async () => {
    await i18n.changeLanguage(Language.EN)
    renderWithProviders(<LoggedOutView reason={LoggedOutReason.OTHER_DEVICE} onLogin={vi.fn()} />)

    expect(screen.getByText(/This session was ended from another device/)).toBeTruthy()
  })

  it('gives the primary button a 44 px touch target', () => {
    renderWithProviders(<LoggedOutView reason={LoggedOutReason.THIS_DEVICE} onLogin={vi.fn()} />)

    const button = screen.getByRole('button', { name: 'Zaloguj ponownie' })

    expect(button.style.minHeight).toBe('2.75rem')
    expect(Number.parseFloat(button.style.minHeight) * 16).toBeGreaterThanOrEqual(44)
  })
})
