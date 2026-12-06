import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { renderWithProviders } from '../../../test/providers'
import { LoginStatus } from '../model'
import { LoginView } from './LoginView'

const PROVIDER_ERROR =
  'Nie udało się połączyć z dostawcą logowania. Spróbuj ponownie albo zaloguj się kontem lokalnym.'
const PROVIDER_ERROR_EN =
  'Could not connect to the sign-in provider. Try again or sign in with a local account.'
const EXPIRED_MESSAGE = 'Zaloguj się ponownie. Wrócisz do miejsca, w którym byłeś: /notes?x=1.'

function renderLogin(overrides: Partial<Parameters<typeof LoginView>[0]> = {}) {
  const onSubmit = vi.fn()
  const onOidc = vi.fn()
  const view = <LoginView local oidc onSubmit={onSubmit} onOidc={onOidc} {...overrides} />
  const result = renderWithProviders(view)
  return { ...result, onSubmit, onOidc }
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
})

describe('LoginView states', () => {
  it('renders the empty local form in Polish', () => {
    renderLogin()

    expect(screen.getByRole('heading', { name: 'Zaloguj się' })).toBeTruthy()
    expect(screen.getByLabelText('Login')).toBeTruthy()
    expect(screen.getByLabelText('Hasło')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Zaloguj' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Zaloguj przez SSO' })).toBeTruthy()
  })

  it('uses the password and autocomplete attributes the browser expects', () => {
    renderLogin()

    const username = screen.getByLabelText('Login')
    const password = screen.getByLabelText('Hasło')
    expect(username.getAttribute('autocomplete')).toBe('username')
    expect(password.getAttribute('type')).toBe('password')
    expect(password.getAttribute('autocomplete')).toBe('current-password')
  })

  it('sends the entered username and password', () => {
    const { onSubmit } = renderLogin()

    fireEvent.change(screen.getByLabelText('Login'), { target: { value: 'jan.kowalski' } })
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'tajne-haslo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj' }))

    const credentials = { username: 'jan.kowalski', password: 'tajne-haslo' }
    expect(onSubmit).toHaveBeenCalledWith(credentials)
  })
})

describe('LoginView submit and error states', () => {
  it('locks the fields and buttons while submitting', () => {
    renderLogin({ status: LoginStatus.SUBMITTING })

    const username = screen.getByLabelText<HTMLInputElement>('Login')
    const password = screen.getByLabelText<HTMLInputElement>('Hasło')
    const submit = screen.getByRole<HTMLButtonElement>('button', { name: 'Logowanie…' })
    const sso = screen.getByRole<HTMLButtonElement>('button', { name: 'Zaloguj przez SSO' })
    expect(username.disabled).toBe(true)
    expect(password.disabled).toBe(true)
    expect(submit.disabled).toBe(true)
    expect(sso.disabled).toBe(true)
  })

  it('shows one generic message for invalid credentials', () => {
    renderLogin({ status: LoginStatus.INVALID_CREDENTIALS })

    expect(screen.getAllByText('Nieprawidłowy login lub hasło.')).toHaveLength(1)
    expect(screen.getByLabelText('Login').getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByLabelText('Hasło').getAttribute('aria-invalid')).toBe('true')
  })

  it('shows the provider error and offers another attempt', () => {
    renderLogin({ status: LoginStatus.OIDC_ERROR })

    expect(screen.getByText(PROVIDER_ERROR)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Spróbuj ponownie przez SSO' })).toBeTruthy()
  })

  it('shows the expired session and where the person returns', () => {
    renderLogin({ status: LoginStatus.SESSION_EXPIRED, redirectTo: '/notes?x=1' })

    expect(screen.getByRole('heading', { name: 'Sesja wygasła' })).toBeTruthy()
    expect(screen.getByText(EXPIRED_MESSAGE)).toBeTruthy()
  })
})

describe('LoginView escaping', () => {
  it('renders a script in the redirect target as text, not as an element', () => {
    const target = '<script>window.__xss = true</script>'
    const { container } = renderLogin({
      status: LoginStatus.SESSION_EXPIRED,
      redirectTo: target,
    })

    expect(screen.getByRole('status').textContent).toContain(target)
    expect(container.querySelector('script')).toBeNull()
  })
})

describe('LoginView available methods', () => {
  it('shows the local form, the divider and the SSO button when both are available', () => {
    renderLogin()

    expect(screen.getByLabelText('Login')).toBeTruthy()
    expect(screen.getByText('lub')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Zaloguj przez SSO' })).toBeTruthy()
    expect(screen.getByText('Zostaniesz przekierowany do dostawcy SSO.')).toBeTruthy()
  })

  it('shows only the local form when SSO is unavailable', () => {
    renderLogin({ oidc: false })

    expect(screen.getByLabelText('Login')).toBeTruthy()
    expect(screen.getByLabelText('Hasło')).toBeTruthy()
    expect(screen.queryByText('lub')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Zaloguj przez SSO' })).toBeNull()
    expect(screen.queryByText('Zostaniesz przekierowany do dostawcy SSO.')).toBeNull()
  })

  it('shows only the SSO button when local login is unavailable', () => {
    const { onOidc } = renderLogin({ local: false })

    expect(screen.queryByLabelText('Login')).toBeNull()
    expect(screen.queryByLabelText('Hasło')).toBeNull()
    expect(screen.queryByText('lub')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj przez SSO' }))
    expect(onOidc).toHaveBeenCalledTimes(1)
  })
})

describe('LoginView unavailable message', () => {
  it('says sign-in is unavailable when neither method works', () => {
    renderLogin({ local: false, oidc: false })

    expect(screen.getByText('Logowanie jest chwilowo niedostępne.')).toBeTruthy()
    expect(screen.queryByLabelText('Login')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Zaloguj przez SSO' })).toBeNull()
  })

  it('renders the unavailable message in English', async () => {
    await i18n.changeLanguage(Language.EN)
    renderLogin({ local: false, oidc: false })

    expect(screen.getByText('Sign-in is currently unavailable.')).toBeTruthy()
  })
})

describe('LoginView translation and touch targets', () => {
  it('renders English texts after the language changes', async () => {
    await i18n.changeLanguage(Language.EN)
    renderLogin()

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeTruthy()
    expect(screen.getByLabelText('Username')).toBeTruthy()
    expect(screen.getByLabelText('Password')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign in with SSO' })).toBeTruthy()
  })

  it('gives every button an accessible name and a 44 px touch target', () => {
    renderLogin()

    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBeGreaterThanOrEqual(2)
    for (const button of buttons) {
      const minHeight = button.style.minHeight
      expect(minHeight).toBe('2.75rem')
      expect(Number.parseFloat(minHeight) * 16).toBeGreaterThanOrEqual(44)
    }
  })
})

describe('LoginView English states', () => {
  it('renders submitting, invalid and provider errors in English', async () => {
    await i18n.changeLanguage(Language.EN)
    renderLogin({ status: LoginStatus.SUBMITTING })
    expect(screen.getByRole('button', { name: 'Signing in…' })).toBeTruthy()
    cleanup()
    renderLogin({ status: LoginStatus.INVALID_CREDENTIALS })
    expect(screen.getByText('Incorrect username or password.')).toBeTruthy()
    cleanup()
    renderLogin({ status: LoginStatus.OIDC_ERROR })
    expect(screen.getByText(PROVIDER_ERROR_EN)).toBeTruthy()
  })

  it('renders the expired state in English', async () => {
    await i18n.changeLanguage(Language.EN)
    renderLogin({ status: LoginStatus.SESSION_EXPIRED, redirectTo: '/notes?x=1' })

    expect(screen.getByRole('heading', { name: 'Session expired' })).toBeTruthy()
    expect(screen.getByText(/Sign in again\. You will return/)).toBeTruthy()
  })
})
