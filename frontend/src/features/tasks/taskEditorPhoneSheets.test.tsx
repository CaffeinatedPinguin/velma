import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ApiRequest } from '../../test/apiAdapter'
import { LIST_HOME } from '../../test/taskListsApi'
import { TAG_FINANCE, TAG_HOME } from '../../test/tagsApi'
import { findPut, openEditor, sentPutBody } from '../../test/tasksEditorApi'
import { setUpTaskScreens } from '../../test/tasksScreen'
import { PHONE_WIDTH, viewport } from '../../test/viewport'

setUpTaskScreens()

/** The phone editor with the "all properties" rows expanded. */
async function openPhoneProperties(): Promise<ApiRequest[]> {
  viewport(PHONE_WIDTH)
  const requests = await openEditor()
  fireEvent.click(screen.getByRole('button', { name: 'Wszystkie właściwości' }))
  return requests
}

async function saveChanges(requests: readonly ApiRequest[]): Promise<Record<string, unknown>> {
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }))
  await waitFor(() => {
    expect(findPut(requests)).toBeDefined()
  })
  return sentPutBody(requests)
}

describe('the phone list sheet', () => {
  it('sends the chosen list, clears the column and closes the sheet', async () => {
    const requests = await openPhoneProperties()
    fireEvent.click(await screen.findByRole('button', { name: 'Lista Praca' }))
    const sheet = await screen.findByRole('dialog', { name: 'Lista' })
    expect(within(sheet).queryByRole('combobox')).toBeNull()
    fireEvent.click(within(sheet).getByRole('radio', { name: 'Dom' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    expect(await saveChanges(requests)).toMatchObject({
      listId: LIST_HOME.id,
      kanbanColumnId: null,
    })
  })

  it('closes the sheet when the already chosen list is tapped again', async () => {
    await openPhoneProperties()
    fireEvent.click(await screen.findByRole('button', { name: 'Lista Praca' }))
    const sheet = await screen.findByRole('dialog', { name: 'Lista' })
    fireEvent.click(within(sheet).getByText('Praca'))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })
})

describe('the phone priority sheet', () => {
  it('closes the sheet when the already chosen priority is tapped again', async () => {
    await openPhoneProperties()
    fireEvent.click(await screen.findByRole('button', { name: 'Priorytet Niski' }))
    const sheet = await screen.findByRole('dialog', { name: 'Priorytet' })
    fireEvent.click(within(sheet).getByText('Niski'))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })
})

describe('the phone tags sheet', () => {
  it('sends the chosen tags and keeps the sheet open', async () => {
    const requests = await openPhoneProperties()
    fireEvent.click(await screen.findByRole('button', { name: 'Tagi Dom' }))
    const sheet = await screen.findByRole('dialog', { name: 'Tagi' })
    expect(within(sheet).queryByRole('combobox')).toBeNull()
    fireEvent.click(within(sheet).getByRole('checkbox', { name: 'Finanse' }))
    expect(screen.queryByRole('dialog')).not.toBeNull()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Zamknij' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    const body = await saveChanges(requests)
    expect(body.tagIds).toEqual([TAG_HOME.id, TAG_FINANCE.id])
  })
})
