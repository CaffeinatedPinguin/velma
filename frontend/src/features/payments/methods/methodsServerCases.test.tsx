import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { apiKey, restoreApi } from '../../../test/apiAdapter'
import { card, errorReply, methodPath } from '../../../test/paymentMethodsApi'
import { change, openEdit, openMethods } from '../../../test/paymentMethodsScreen'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../../test/viewport'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('a card that is in the history (409)', () => {
  async function conflict(): Promise<HTMLElement> {
    await openMethods(undefined, {
      [apiKey('PUT', methodPath('red'))]: errorReply(409, 'payment_method_in_use'),
    })
    const form = await openEdit('Karta główna')

    change('Nazwa', 'Karta domowa', form)
    change('Ostatnie 4 cyfry', '9999', form)
    fireEvent.click(within(form).getByRole('button', { name: 'Zapisz' }))
    await within(form).findByText('Nie można zmienić cyfr ani daty')

    return form
  }

  it('locks the digits and the date and explains why at the fields', async () => {
    const form = await conflict()

    expect(within(form).getByText(/Metoda jest w historii płatności/)).toBeTruthy()
    const digits = within(form).getByLabelText<HTMLInputElement>('Ostatnie 4 cyfry')

    expect(digits.disabled).toBe(true)
    expect(digits.value).toBe('4242')
    expect(within(form).getByLabelText<HTMLInputElement>('Ważna do').disabled).toBe(true)
  })

  it('keeps the rest of the draft', async () => {
    const form = await conflict()

    expect(within(form).getByLabelText<HTMLInputElement>('Nazwa').value).toBe('Karta domowa')
  })
})

describe('any other failure of a save', () => {
  it('keeps the draft and says so', async () => {
    await openMethods(undefined, {
      [apiKey('PUT', methodPath('cash'))]: errorReply(500, 'internal_error'),
    })
    const form = await openEdit('Gotówka')

    change('Nazwa', 'Kasa', form)
    fireEvent.click(within(form).getByRole('button', { name: 'Zapisz' }))
    expect(await screen.findByText('Nie udało się zapisać')).toBeTruthy()
    expect(screen.getByText('Zmiany zostały w formularzu.')).toBeTruthy()
    expect(screen.getByDisplayValue('Kasa')).toBeTruthy()
  })
})

describe('removing a method', () => {
  it('confirms, deletes and refreshes the list', async () => {
    const { requests } = await openMethods()
    const form = await openEdit('Gotówka')

    fireEvent.click(within(form).getByRole('button', { name: 'Usuń metodę' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć metodę „Gotówka”?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń' }))
    await waitFor(() => {
      expect(requests).toContainEqual(
        expect.objectContaining({ method: 'DELETE', url: methodPath('cash') }),
      )
    })
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Gotówka' })).toBeNull()
    })
  })

  it('offers no deletion for a retired method', async () => {
    await openMethods()
    fireEvent.click(screen.getByRole('radio', { name: 'Wycofane' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Stary bank' }))
    await screen.findByDisplayValue('Stary bank')
    expect(screen.queryByRole('button', { name: 'Usuń metodę' })).toBeNull()
  })
})

describe('the query cache', () => {
  it('refreshes every payments query when a method changes', async () => {
    const { queryClient } = await openMethods()
    const other = ['payments', 'services', 'choices']

    queryClient.setQueryData(other, ['another list'])
    const form = await openEdit('Gotówka')

    change('Nazwa', 'Kasa', form)
    fireEvent.click(within(form).getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(queryClient.getQueryState(other)?.isInvalidated).toBe(true)
    })
  })
})

describe('the phone', () => {
  it('opens the form over the whole screen with a way back', async () => {
    viewport(PHONE_WIDTH)
    await openMethods()
    const form = await openEdit('Gotówka')

    expect(within(form).getByRole('button', { name: 'Usuń metodę' })).toBeTruthy()
    fireEvent.click(within(form).getByRole('button', { name: 'Zamknij' }))
    expect(screen.queryByRole('region', { name: 'Edytuj metodę' })).toBeNull()
  })
})

describe('a method the API reports as used', () => {
  it('locks the kind, digits, expiry and single-use from the start, the name stays', async () => {
    const used = card(
      'used',
      'Zajęta',
      { month: 8, year: 2029, expiresOn: '2029-08-31' },
      { identityLocked: true },
    )
    const { requests } = await openMethods([used])
    const form = await openEdit('Zajęta')

    expect(within(form).getByText(/Metoda jest w historii płatności/)).toBeTruthy()
    expect(within(form).getByLabelText<HTMLInputElement>('Ostatnie 4 cyfry').disabled).toBe(true)
    expect(within(form).getByLabelText<HTMLInputElement>('Ważna do').disabled).toBe(true)
    expect(within(form).getByRole<HTMLInputElement>('radio', { name: 'Konto' }).disabled).toBe(true)
    expect(
      within(form).getByRole<HTMLInputElement>('checkbox', { name: /jednorazowa/ }).disabled,
    ).toBe(true)
    change('Nazwa', 'Nowa nazwa', form)
    fireEvent.click(within(form).getByRole('button', { name: 'Zapisz' }))
    await waitFor(() => {
      expect(requests.some((request) => request.method === 'PUT')).toBe(true)
    })
  })
})
