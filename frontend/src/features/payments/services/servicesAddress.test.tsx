import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { service } from '../../../test/paymentServicesApi'
import { fakeToday, openServices } from '../../../test/paymentServicesScreen'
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

describe('the services address', () => {
  it('falls back to the active services for an unknown state and does not carry it on', async () => {
    const { router, requests } = await openServices(
      { services: [service()] },
      '/payments/services?state=bogus',
    )

    expect(router.state.location.search).toEqual({})
    const first = requests.find((request) => request.url.endsWith('/payments/services'))

    expect(first?.params).toMatchObject({ state: 'ACTIVE' })
    fireEvent.click(screen.getByLabelText('Zakończone'))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({ state: 'ENDED' })
    })
  })
})
