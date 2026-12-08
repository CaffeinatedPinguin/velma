import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Language } from '../shared/i18n/language'
import { FROZEN_NOW, renderDueSheet, useLanguage } from './dueSheet'
import { findPut, openEditor, sentPutBody } from './tasksEditorApi'
import { setUpTaskScreens } from './tasksScreen'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from './viewport'

setUpTaskScreens()

describe('the editor property bar hooks', () => {
  it('marks every chip with its property so only long names can be shortened', async () => {
    await openEditor()

    const due = await screen.findByRole('button', { name: 'Termin: Dziś 18:00' })
    expect(due.getAttribute('data-property')).toBe('due')
    const list = screen.getByRole('button', { name: 'Lista: Praca' })
    expect(list.getAttribute('data-property')).toBe('list')
    expect(
      screen.getByRole('button', { name: 'Priorytet: Niski' }).getAttribute('data-property'),
    ).toBe('priority')
    expect(
      screen.getByRole('button', { name: 'Powtarzanie: brak' }).getAttribute('data-property'),
    ).toBe('recurrence')
    expect(
      screen.getByRole('button', { name: 'Przypomnienia: 15 min' }).getAttribute('data-property'),
    ).toBe('reminders')
    const tags = await screen.findByRole('button', { name: 'Tagi: Dom' })
    expect(tags.getAttribute('data-property')).toBe('tags')
    expect(within(tags).getByText('Dom')).toBeTruthy()
  })
})

describe('the phone property sheets', () => {
  it('selects a priority from the sheet rows and saves it', async () => {
    viewport(PHONE_WIDTH)
    const requests = await openEditor()
    fireEvent.click(screen.getByRole('button', { name: 'Priorytet: Niski' }))
    const dialog = await screen.findByRole('dialog', { name: 'Priorytet' })

    expect(within(dialog).queryByRole('combobox')).toBeNull()
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Wysoki' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }))

    await waitFor(() => {
      expect(findPut(requests)).toBeDefined()
    })
    expect(sentPutBody(requests)).toMatchObject({ priority: 'HIGH' })
  })
})

describe('the phone due panel heading', () => {
  beforeEach(async () => {
    viewport(PHONE_WIDTH)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(FROZEN_NOW))
    await useLanguage(Language.PL)
  })

  afterEach(() => {
    vi.useRealTimers()
    viewport(DESKTOP_WIDTH)
  })

  it('shows the date title once, in the drawer header', () => {
    renderDueSheet({ value: null })
    fireEvent.click(screen.getByRole('button', { name: /^Data/ }))

    const dialog = screen.getByRole('dialog', { name: 'Data' })
    expect(within(dialog).getAllByText('Data')).toHaveLength(1)
  })

  it('shows the time title once, in the drawer header', () => {
    renderDueSheet({ value: null })
    fireEvent.click(screen.getByRole('button', { name: /^Czas/ }))

    const dialog = screen.getByRole('dialog', { name: 'Czas' })
    expect(within(dialog).getAllByText('Czas')).toHaveLength(1)
  })
})
