import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { occurrence } from '../../../test/paymentOccurrencesApi'
import { historyPath, jsonBody, service } from '../../../test/paymentServicesApi'
import { fakeToday, openServices } from '../../../test/paymentServicesScreen'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

const POWER = service()
const DETAIL = `/payments/services/${POWER.id}`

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

async function openForm(): Promise<{
  requests: Awaited<ReturnType<typeof openServices>>['requests']
}> {
  const opened = await openServices(
    {
      services: [POWER],
      onRequest: (request) =>
        request.method === 'POST' && request.url === historyPath(POWER.id)
          ? { status: 201, data: { ...occurrence({ origin: 'ADDITIONAL' }), ...jsonBody(request) } }
          : undefined,
    },
    DETAIL,
    'Prąd',
  )

  await screen.findByRole('region', { name: 'Prąd' })
  fireEvent.click(screen.getByRole('button', { name: /^Więcej: odnów/ }))
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Dodaj płatność' }))

  return { requests: opened.requests }
}

describe('the additional payment of a service', () => {
  it('opens the form of that service in the inspector, with its currency and no kind switch', async () => {
    await openForm()
    const form = await screen.findByRole('region', { name: 'Dodaj płatność' })

    expect(within(form).queryByRole('radio', { name: 'Jednorazowa' })).toBeNull()
    expect(within(form).getByLabelText<HTMLInputElement>(/Waluta/).value).toBe('PLN')
  })

  it('saves to the service and returns to its details', async () => {
    const { requests } = await openForm()
    const form = await screen.findByRole('region', { name: 'Dodaj płatność' })

    fireEvent.change(within(form).getByLabelText('Tytuł'), { target: { value: 'Dopłata' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) => request.method === 'POST' && request.url === historyPath(POWER.id),
        ),
      ).toBe(true)
    })
    expect(await screen.findByRole('region', { name: 'Prąd' })).toBeTruthy()
  })

  it('asks once before a changed form is closed', async () => {
    await openForm()
    const form = await screen.findByRole('region', { name: 'Dodaj płatność' })

    fireEvent.change(within(form).getByLabelText('Tytuł'), { target: { value: 'x' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Anuluj' }))
    expect(await screen.findByText('Odrzucić zmiany?')).toBeTruthy()
  })
})
