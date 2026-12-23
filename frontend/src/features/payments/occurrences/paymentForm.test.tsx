import { MantineProvider } from '@mantine/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { mockApi, restoreApi } from '../../../test/apiAdapter'
import { occurrenceServer, occurrence, TAGS_PATH } from '../../../test/paymentOccurrencesApi'
import { historyPath } from '../../../test/paymentServicesApi'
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

describe('the tag counters', () => {
  it('are reloaded after a one-off payment was added', async () => {
    const { requests, onSaved } = renderForm()
    const tagLoads = (): number =>
      requests.filter((request) => request.method === 'GET' && request.url === TAGS_PATH).length

    await waitFor(() => {
      expect(tagLoads()).toBe(1)
    })
    fireEvent.change(screen.getByLabelText('Tytuł'), { target: { value: 'Rower' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(onSaved).toHaveBeenCalled()
    })
    await waitFor(() => {
      expect(tagLoads()).toBe(2)
    })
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

    expect(call?.url).toBe(historyPath('service-1'))
    expect(JSON.parse(String(call?.data))).not.toHaveProperty('tagIds')
    expect(within(document.body).queryByLabelText('Tagi')).toBeNull()
  })
})

async function chooseService(title: string): Promise<void> {
  fireEvent.click(screen.getByRole('radio', { name: 'Do usługi' }))
  const picker = screen.getByRole<HTMLInputElement>('combobox', { name: 'Usługa' })

  await waitFor(() => {
    expect(picker.disabled).toBe(false)
  })
  fireEvent.click(picker)
  fireEvent.click(await screen.findByRole('option', { name: title }))
}

describe('the kind of the payment', () => {
  it('offers the switch only when the caller does not fix a service', () => {
    renderForm()
    expect(screen.getByRole('radio', { name: 'Jednorazowa' })).toBeTruthy()
    cleanup()
    renderForm('service-1')
    expect(screen.queryByRole('radio', { name: 'Jednorazowa' })).toBeNull()
  })

  it('needs a service for an additional payment', async () => {
    const { requests } = renderForm()

    fireEvent.click(screen.getByRole('radio', { name: 'Do usługi' }))
    fireEvent.change(screen.getByLabelText('Tytuł'), { target: { value: 'Dopłata' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))
    expect(await screen.findByText('Wybierz usługę.')).toBeTruthy()
    expect(requests.some((request) => request.method === 'POST')).toBe(false)
  })
})

describe('the currency of the kind', () => {
  it('takes the currency of the service when none was typed and keeps the common fields', async () => {
    const { requests, onSaved } = renderForm()

    fireEvent.change(screen.getByLabelText('Tytuł'), { target: { value: 'Dopłata' } })
    await chooseService('Hosting')
    expect(screen.getByLabelText<HTMLInputElement>(/Waluta/).value).toBe('EUR')
    expect(screen.getByLabelText<HTMLInputElement>('Tytuł').value).toBe('Dopłata')
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(onSaved).toHaveBeenCalled()
    })
    expect(requests.find((request) => request.method === 'POST')?.url).toBe(historyPath('svc-eur'))
  })

  it('keeps a currency the person typed', async () => {
    renderForm()
    fireEvent.change(screen.getByLabelText('Waluta'), { target: { value: 'usd' } })
    await chooseService('Hosting')
    expect(screen.getByLabelText<HTMLInputElement>(/Waluta/).value).toBe('USD')
  })
})
