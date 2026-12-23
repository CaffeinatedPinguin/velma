import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { Language } from '../../shared/i18n/language'
import { mockApi } from '../../test/apiAdapter'
import { useLanguage } from '../../test/dueSheet'
import { kanbanBoardResponder } from '../../test/kanbanApi'
import { renderApp } from '../../test/renderApp'
import { LIST_WORK } from '../../test/taskListsApi'

beforeEach(async () => {
  window.localStorage.clear()
  await useLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
})

describe('the "Bez kolumny" column', () => {
  it('is hidden while empty, can be shown and hidden again', async () => {
    mockApi(
      kanbanBoardResponder({
        listId: LIST_WORK.id,
        tasks: { tasks: [], occurrences: [] },
        columns: [{ id: 'todo', name: 'Do zrobienia', position: 1 }],
      }),
    )
    renderApp(`/lists/${LIST_WORK.id}?view=kanban`)
    const show = await screen.findByRole('button', { name: 'Pokaż „Bez kolumny” (0)' })

    expect(screen.queryByRole('region', { name: 'Kolumna Bez kolumny' })).toBeNull()

    fireEvent.click(show)
    const noColumn = screen.getByRole('region', { name: 'Kolumna Bez kolumny' })

    fireEvent.click(within(noColumn).getByRole('button', { name: 'Ukryj kolumnę „Bez kolumny”' }))

    expect(screen.queryByRole('region', { name: 'Kolumna Bez kolumny' })).toBeNull()
  })
})
