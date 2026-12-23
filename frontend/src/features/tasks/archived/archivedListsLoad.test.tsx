import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../../test/apiAdapter'
import type { ApiRequest } from '../../../test/apiAdapter'
import {
  LIST_ARCHIVED,
  LIST_WORK,
  TASK_LISTS_PATH,
  internalFailure,
  listParams,
  taskListPage,
  taskListsResponder,
} from '../../../test/taskListsApi'
import { renderApp } from '../../../test/renderApp'
import { setUpTaskListsScreen } from '../../../test/taskListsScreen'

setUpTaskListsScreen()

const ARCHIVED_LOAD_ERROR = 'Nie udało się wczytać zarchiwizowanych list.'

function isArchivedLoad(request: ApiRequest): boolean {
  return (
    request.method === 'GET' &&
    request.url === TASK_LISTS_PATH &&
    listParams(request).archived === true
  )
}

// A failed archive load is not an empty archive: the section keeps the message
// and a retry instead of disappearing with the rows it would have shown.
describe('loading the archived lists', () => {
  it('shows the load error with a retry instead of an empty archive', async () => {
    let fail = true
    const base = taskListsResponder({ active: [LIST_WORK], archived: [] })
    const requests = mockApi((request) => {
      if (isArchivedLoad(request)) {
        if (fail) {
          fail = false

          return internalFailure()
        }

        return { status: 200, data: taskListPage([LIST_ARCHIVED]) }
      }

      return base(request)
    })

    renderApp('/lists')

    expect(await screen.findByText(ARCHIVED_LOAD_ERROR)).toBeTruthy()
    // The active card loaded, so the message names the archive, not the page.
    expect(screen.queryByText('Nie udało się wczytać list.')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))

    const archived = await screen.findByRole('region', { name: 'Zarchiwizowane' })

    fireEvent.click(within(archived).getByRole('button', { name: 'Zarchiwizowane' }))
    expect(await within(archived).findByText('Stare')).toBeTruthy()
    expect(requests.filter(isArchivedLoad).length).toBeGreaterThanOrEqual(2)
  })
})
