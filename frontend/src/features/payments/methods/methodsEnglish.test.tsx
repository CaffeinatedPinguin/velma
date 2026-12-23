import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { mockApi, restoreApi } from '../../../test/apiAdapter'
import { methodsServer } from '../../../test/paymentMethodsApi'
import { EXPIRED, fakeToday, RED_SOON, row } from '../../../test/paymentMethodsScreen'
import { renderApp } from '../../../test/renderApp'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

beforeEach(async () => {
  fakeToday()
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  vi.useRealTimers()
})

describe('the methods screen in English', () => {
  it('shows the title and the expiry texts', async () => {
    mockApi(methodsServer({ methods: [RED_SOON, EXPIRED], language: 'EN' }).respond)
    renderApp('/payments/methods')
    await screen.findByRole('button', { name: 'Karta główna' })
    expect(screen.getByRole('heading', { name: 'Payment methods' })).toBeTruthy()
    expect(within(row('Karta główna')).getAllByText('expires in 8 days').length).toBeGreaterThan(0)
    expect(within(row('Stara')).getAllByText('expired').length).toBeGreaterThan(0)
  })
})
