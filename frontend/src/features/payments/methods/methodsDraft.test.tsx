import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { addButton, openEdit, openMethods, openRow } from '../../../test/paymentMethodsScreen'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

const DISCARD = 'Odrzucić zmiany?'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

async function openChanged(): Promise<void> {
  await openMethods()
  await openEdit('Gotówka')
  fireEvent.change(screen.getByDisplayValue('Gotówka'), { target: { value: 'Kasa' } })
}

describe('a clean draft', () => {
  it('lets another row open at once, without a question', async () => {
    await openMethods()
    await openEdit('Gotówka')
    openRow('Konto główne')
    expect(await screen.findByDisplayValue('Konto główne')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes at once', async () => {
    await openMethods()
    const form = await openEdit('Gotówka')

    fireEvent.click(within(form).getByRole('button', { name: 'Anuluj' }))
    expect(screen.queryByRole('region', { name: 'Edytuj metodę' })).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('a changed draft and another row', () => {
  it('asks once, and cancel keeps the draft', async () => {
    await openChanged()
    openRow('Konto główne')
    const dialog = await screen.findByRole('dialog', { name: DISCARD })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Anuluj' }))
    expect(screen.getByDisplayValue('Kasa')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('switches after "Odrzuć"', async () => {
    await openChanged()
    openRow('Konto główne')
    const dialog = await screen.findByRole('dialog', { name: DISCARD })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Odrzuć' }))
    expect(await screen.findByDisplayValue('Konto główne')).toBeTruthy()
  })
})

describe('a changed draft and the other ways out', () => {
  it('asks before the form closes', async () => {
    await openChanged()
    fireEvent.click(
      within(screen.getByRole('region', { name: 'Edytuj metodę' })).getByRole('button', {
        name: 'Anuluj',
      }),
    )
    expect(await screen.findByRole('dialog', { name: DISCARD })).toBeTruthy()
  })

  it('asks before "Dodaj metodę" replaces it', async () => {
    await openChanged()
    fireEvent.click(addButton())
    expect(await screen.findByRole('dialog', { name: DISCARD })).toBeTruthy()
  })
})
