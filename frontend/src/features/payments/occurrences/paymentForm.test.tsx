import { MantineProvider } from '@mantine/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { mockApi, restoreApi } from '../../../test/apiAdapter'
import { occurrenceServer, occurrence } from '../../../test/paymentOccurrencesApi'
import { PaymentForm } from './PaymentForm'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

function renderForm(serviceId?: string): {
  requests: ReturnType<typeof mockApi>
  onSaved: ReturnType<typeof vi.fn>
} {
  const requests = mockApi(occurrenceServer({ occurrence: occurrence() }).respond)
  const onSaved = vi.fn()
  render(
    <MantineProvider env="test">
      <QueryClientProvider client={new QueryClient()}>
        <PaymentForm serviceId={serviceId} onSaved={onSaved} onClose={vi.fn()} />
      </QueryClientProvider>
    </MantineProvider>,
  )
  return { requests, onSaved }
}

describe('a one-off payment', () => {
  it('needs a title and sends nothing without one', () => {
    const { requests } = renderForm()
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))
    expect(screen.getByText('Podaj tytuł do 255 znaków.')).toBeTruthy()
    expect(requests.some((request) => request.method === 'POST')).toBe(false)
  })

  it('sends an unknown amount as null and the due date, then reports it saved', async () => {
    const { requests, onSaved } = renderForm()
    fireEvent.change(screen.getByLabelText('Tytuł'), {
      target: { value: ' Ubezpieczenie roweru ' },
    })
    fireEvent.change(screen.getByLabelText('Termin'), { target: { value: '2027-01-20' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(onSaved).toHaveBeenCalled()
    })
    const call = requests.find((request) => request.method === 'POST')
    expect(JSON.parse(String(call?.data))).toEqual({
      title: 'Ubezpieczenie roweru',
      amount: null,
      currency: 'PLN',
      dueDate: '2027-01-20',
      tagIds: [],
    })
  })

  it('keeps a known zero amount', async () => {
    const { requests, onSaved } = renderForm()
    fireEvent.change(screen.getByLabelText('Tytuł'), { target: { value: 'Bezpłatna' } })
    fireEvent.change(screen.getByLabelText(/Kwota/), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(onSaved).toHaveBeenCalled()
    })
    const call = requests.find((request) => request.method === 'POST')
    expect(JSON.parse(String(call?.data))).toMatchObject({ amount: 0 })
  })
})

describe('an additional payment', () => {
  it('goes to its service, inherits the tags and has no tag picker', async () => {
    const { requests, onSaved } = renderForm('service-1')
    expect(screen.getByText('Tagi dziedziczone z usługi.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Tytuł'), { target: { value: 'Dopłata' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(onSaved).toHaveBeenCalled()
    })
    const call = requests.find((request) => request.method === 'POST')
    expect(call?.url).toBe('/api/v1/payments/services/service-1/occurrences')
    expect(JSON.parse(String(call?.data))).not.toHaveProperty('tagIds')
    expect(within(document.body).queryByLabelText('Tagi')).toBeNull()
  })
})
