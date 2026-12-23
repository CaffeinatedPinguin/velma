import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { change, openMethods, openNew, sentBody } from '../../../test/paymentMethodsScreen'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('the last four digits', () => {
  it('accept digits only, with autocomplete off', async () => {
    await openMethods()
    const form = await openNew()
    const digits = within(form).getByLabelText<HTMLInputElement>('Ostatnie 4 cyfry')

    expect(digits.getAttribute('autocomplete')).toBe('off')
    expect(digits.getAttribute('inputmode')).toBe('numeric')
    fireEvent.change(digits, { target: { value: '12a4' } })
    expect(digits.value).toBe('124')
  })

  it('show the error once the field is left', async () => {
    await openMethods()
    const form = await openNew()

    change('Ostatnie 4 cyfry', '12', form)
    expect(within(form).queryByText('Podaj dokładnie cztery cyfry.')).toBeNull()
    fireEvent.blur(within(form).getByLabelText('Ostatnie 4 cyfry'))
    expect(within(form).getByText('Podaj dokładnie cztery cyfry.')).toBeTruthy()
  })
})

describe('saving a new card', () => {
  it('sends the trimmed name, the digits and the expiry, then refreshes the list', async () => {
    const { requests } = await openMethods()
    const form = await openNew()

    change('Nazwa', ' Nowa karta ', form)
    change('Ostatnie 4 cyfry', '1234', form)
    change('Ważna do', '5/2028', form)
    fireEvent.click(within(form).getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(requests.some((request) => request.method === 'POST')).toBe(true)
    })
    expect(sentBody(requests, 'POST')).toEqual({
      type: 'CARD',
      name: 'Nowa karta',
      lastFour: '1234',
      expiryMonth: 5,
      expiryYear: 2028,
      singleUse: false,
      expiryReminderMode: 'INHERIT',
    })
    expect(await screen.findByRole('button', { name: 'Nowa karta' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Nowa metoda' })).toBeNull()
  })

  it('does not send an invalid form and shows every error', async () => {
    const { requests } = await openMethods()
    const form = await openNew()

    change('Ostatnie 4 cyfry', '12', form)
    fireEvent.click(within(form).getByRole('button', { name: 'Zapisz' }))
    expect(within(form).getByText('Podaj nazwę do 120 znaków.')).toBeTruthy()
    expect(within(form).getByText('Podaj dokładnie cztery cyfry.')).toBeTruthy()
    expect(requests.some((request) => request.method === 'POST')).toBe(false)
  })
})

describe('the reminder of a card', () => {
  it('offers the days of an own reminder', async () => {
    await openMethods()
    const form = await openNew()

    fireEvent.click(within(form).getByRole('radio', { name: 'Własne' }))
    expect(within(form).getByLabelText<HTMLInputElement>('Ile dni przed').value).toBe('14')
  })

  it('is gone for a single-use card', async () => {
    await openMethods()
    const form = await openNew()

    expect(within(form).getByText('Przypomnienie o wygaśnięciu')).toBeTruthy()
    fireEvent.click(within(form).getByRole('checkbox', { name: /Karta jednorazowa/ }))
    expect(within(form).queryByText('Przypomnienie o wygaśnięciu')).toBeNull()
  })
})

describe('the fields of a kind', () => {
  it('show a bank field for an account and no digits', async () => {
    await openMethods()
    const form = await openNew()

    fireEvent.click(within(form).getByRole('radio', { name: 'Konto' }))
    expect(within(form).getByLabelText('Bank')).toBeTruthy()
    expect(within(form).queryByLabelText('Ostatnie 4 cyfry')).toBeNull()
  })

  it('check the e-mail of PayPal and drop it for cash', async () => {
    await openMethods()
    const form = await openNew()

    fireEvent.click(within(form).getByRole('radio', { name: 'PayPal' }))
    change('E-mail', 'nobody', form)
    fireEvent.blur(within(form).getByLabelText('E-mail'))
    expect(within(form).getByText('Podaj poprawny adres e-mail.')).toBeTruthy()
    fireEvent.click(within(form).getByRole('radio', { name: 'Gotówka' }))
    expect(within(form).queryByLabelText('E-mail')).toBeNull()
  })
})
