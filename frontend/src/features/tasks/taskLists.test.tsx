import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply } from '../../test/apiAdapter'
import {
  CATALOG,
  LIST_ARCHIVED,
  LIST_HOME,
  LIST_WORK,
  MISSING_LIST_ID,
  TASK_LISTS_PATH,
  hasRequest,
  internalFailure,
  listParams,
  taskListPage,
  taskListPath,
  taskListsResponder,
  sentBody,
} from '../../test/taskListsApi'
import { openListMenu, renderListsPage, setUpTaskListsScreen } from '../../test/taskListsScreen'
import { renderApp } from '../../test/renderApp'
import { PHONE_WIDTH, viewport } from '../../test/viewport'

setUpTaskListsScreen()

function card(): HTMLElement {
  return screen.getByRole('region', { name: 'Listy' })
}

function rowNames(): string[] {
  const rows = within(card()).getAllByRole('listitem')

  return rows.map((row) => row.querySelector('span')?.textContent ?? '')
}

describe('the lists navigation', () => {
  it('shows the inbox first, the active lists in server order and no archived list', async () => {
    mockApi(taskListsResponder())
    renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Moje listy' })

    await within(nav).findByText('Dom')
    expect(within(nav).queryByText('Stare')).toBeNull()
    const labels = within(nav)
      .getAllByRole('link')
      .map((link) => link.textContent)

    expect(labels).toEqual(['Moje listy', 'Skrzynka', 'Praca', 'Dom', 'Nowa lista'])
  })
})

describe('the navigation catalog and the phone sheet', () => {
  it('loads every page of the active catalog', async () => {
    const requests = mockApi((request) => {
      if (request.method === 'GET' && request.url === TASK_LISTS_PATH) {
        const page = listParams(request).page ?? 0

        return { status: 200, data: taskListPage(page === 0 ? [LIST_WORK] : [LIST_HOME], page, 2) }
      }

      return taskListsResponder()(request)
    })

    renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Moje listy' })

    expect(await within(nav).findByText('Dom')).toBeTruthy()
    const pages = requests
      .filter((request) => request.method === 'GET' && request.url === TASK_LISTS_PATH)
      .map((request) => listParams(request).page)
      .sort()

    expect(pages).toEqual([0, 1])
  })

  it('shows the same section in the phone Lists sheet', async () => {
    viewport(PHONE_WIDTH)
    mockApi(taskListsResponder())
    renderApp('/')

    fireEvent.click(await screen.findByRole('button', { name: 'Listy' }))
    const sheet = await screen.findByRole('dialog', { name: 'Listy' })

    expect(await within(sheet).findByRole('link', { name: 'Skrzynka' })).toBeTruthy()
    expect(within(sheet).getByRole('link', { name: 'Praca' })).toBeTruthy()
    expect(within(sheet).getByRole('link', { name: 'Dom' })).toBeTruthy()
    expect(within(sheet).queryByText('Stare')).toBeNull()
  })
})

describe('the lists page rows', () => {
  it('shows the inbox first with no menu, then the active rows', async () => {
    await renderListsPage()

    const inbox = within(card()).getByText('Skrzynka').closest('li')

    expect(inbox).not.toBeNull()
    expect(within(inbox as HTMLElement).getByText('domyślna')).toBeTruthy()
    expect(within(inbox as HTMLElement).queryByRole('button')).toBeNull()
    expect(rowNames()).toEqual(['Skrzynka', 'Praca', 'Dom'])
    expect(screen.getByRole('button', { name: 'Akcje listy „Dom”' })).toBeTruthy()
  })

  it('keeps the inbox and leaves the create action to the header when there are no lists', async () => {
    mockApi(taskListsResponder({ active: [], archived: [] }))
    renderApp('/lists')

    expect(await screen.findByText('Nie masz jeszcze list.')).toBeTruthy()
    expect(within(card()).getByText('Skrzynka')).toBeTruthy()
    expect(within(card()).queryByRole('button', { name: 'Nowa lista' })).toBeNull()
    expect(screen.getAllByRole('button', { name: 'Nowa lista' }).length).toBeGreaterThan(0)
  })
})

describe('the list menu tooltip', () => {
  it('describes the icon-only button on keyboard focus and keeps its accessible name', async () => {
    await renderListsPage()

    const menu = screen.getByRole('button', { name: 'Akcje listy „Dom”' })

    menu.focus()

    const tooltip = await screen.findByRole('tooltip')

    expect(tooltip.textContent).toBe('Akcje listy „Dom”')
    expect(menu.getAttribute('aria-label')).toBe('Akcje listy „Dom”')
  })
})

describe('loading the lists', () => {
  it('shows grey rows while loading and the rows afterwards', async () => {
    let release: (reply: ApiReply) => void = () => undefined
    const pending = new Promise<ApiReply>((resolve) => {
      release = resolve
    })

    mockApi((request) => {
      if (request.method === 'GET' && request.url === TASK_LISTS_PATH) {
        if (listParams(request).archived !== true) {
          return pending
        }
      }

      return taskListsResponder()(request)
    })
    renderApp('/lists')

    const region = await screen.findByRole('region', { name: 'Listy' })

    expect(region.querySelector('[aria-busy="true"]')).not.toBeNull()
    release({ status: 200, data: taskListPage(CATALOG.active) })
    expect(await within(region).findByText('Praca')).toBeTruthy()
  })
})

describe('a failed list load', () => {
  it('shows the load error and retries the same query', async () => {
    let fail = true
    const requests = mockApi((request) => {
      if (
        request.method === 'GET' &&
        request.url === TASK_LISTS_PATH &&
        listParams(request).archived !== true
      ) {
        if (fail) {
          fail = false

          return internalFailure()
        }

        return { status: 200, data: taskListPage(CATALOG.active) }
      }

      return taskListsResponder()(request)
    })

    renderApp('/lists')

    expect(await screen.findByText('Nie udało się wczytać list.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    const region = await screen.findByRole('region', { name: 'Listy' })

    expect(await within(region).findByText('Praca')).toBeTruthy()
    const loads = requests.filter(
      (request) => request.method === 'GET' && request.url === TASK_LISTS_PATH,
    )

    expect(loads.length).toBeGreaterThanOrEqual(2)
  })
})

describe('list names from the API', () => {
  it('renders a name as text, never as markup', async () => {
    const dangerous = { ...LIST_WORK, name: '<img src=x onerror=alert(1)>' }

    mockApi(taskListsResponder({ active: [dangerous], archived: [] }))
    renderApp('/lists')

    const names = await screen.findAllByText('<img src=x onerror=alert(1)>')

    expect(names.length).toBeGreaterThan(0)
    expect(document.querySelector('img')).toBeNull()
  })
})

describe('a list view route', () => {
  it('shows the not-found state when the list does not exist', async () => {
    mockApi(taskListsResponder())
    renderApp(`/lists/${MISSING_LIST_ID}`)

    expect(await screen.findByRole('heading', { name: 'Nie znaleziono' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Przejdź do Dziś' })).toBeTruthy()
  })

  it('shows the not-found state for a malformed id without a detail request', async () => {
    const requests = mockApi(taskListsResponder())

    renderApp('/lists/not-a-list-id')

    expect(await screen.findByRole('heading', { name: 'Nie znaleziono' })).toBeTruthy()
    expect(hasRequest(requests, 'GET', taskListPath('not-a-list-id'))).toBe(false)
  })
})

describe('moving a list', () => {
  it('moves by the position of the active neighbour, skipping an archived list', async () => {
    const requests = await renderListsPage()

    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś wyżej' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'PUT', `${taskListPath(LIST_HOME.id)}/position`)).toBe(true)
    })
    expect(sentBody(requests, 'PUT')).toEqual({ targetPosition: LIST_WORK.position })
  })

  it('disables move up on the first row', async () => {
    await renderListsPage()
    openListMenu('Praca')
    const moveUp = await screen.findByRole('menuitem', { name: 'Przenieś wyżej' })

    expect(moveUp.getAttribute('aria-disabled')).toBe('true')
  })

  it('disables move down on the last row', async () => {
    await renderListsPage()
    openListMenu('Dom')
    const moveDown = await screen.findByRole('menuitem', { name: 'Przenieś niżej' })

    expect(moveDown.getAttribute('aria-disabled')).toBe('true')
  })
})

describe('a failed move', () => {
  it('keeps the saved order and retries the same move', async () => {
    let fail = true
    const base = taskListsResponder()
    const requests = mockApi((request) => {
      if (request.method === 'PUT' && request.url === `${taskListPath(LIST_HOME.id)}/position`) {
        if (fail) {
          fail = false

          return internalFailure()
        }

        return { status: 200, data: CATALOG.active }
      }

      return base(request)
    })

    renderApp('/lists')
    await screen.findAllByText('Praca')
    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Przenieś wyżej' }))

    expect(await screen.findByText('Nie udało się zmienić kolejności list.')).toBeTruthy()
    expect(rowNames()).toEqual(['Skrzynka', 'Praca', 'Dom'])

    fireEvent.click(screen.getByRole('button', { name: 'Ponów zmianę kolejności' }))
    await waitFor(() => {
      expect(requests.filter((request) => request.method === 'PUT')).toHaveLength(2)
    })
    await waitFor(() => {
      expect(screen.queryByText('Nie udało się zmienić kolejności list.')).toBeNull()
    })
  })
})

describe('archiving and deleting a list', () => {
  it('archives from the menu and restores from the archived section', async () => {
    const requests = await renderListsPage()

    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Archiwizuj' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'PATCH', taskListPath(LIST_HOME.id))).toBe(true)
    })
    expect(sentBody(requests, 'PATCH')).toEqual({ archived: true })

    const archived = screen.getByRole('region', { name: 'Zarchiwizowane' })

    fireEvent.click(within(archived).getByRole('button', { name: 'Zarchiwizowane' }))
    fireEvent.click(await within(archived).findByRole('button', { name: 'Przywróć' }))

    await waitFor(() => {
      const restores = requests.filter(
        (request) => request.method === 'PATCH' && request.url.endsWith(LIST_ARCHIVED.id),
      )

      expect(restores).toHaveLength(1)
    })
  })

  it('asks for confirmation with the irreversible warning and sends the delete', async () => {
    const requests = await renderListsPage()

    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń listę' }))

    const dialog = await screen.findByRole('dialog', { name: 'Usunąć listę „Dom”?' })

    expect(within(dialog).getByText('Usunięcie listy jest nieodwracalne.')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń listę' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'DELETE', taskListPath(LIST_HOME.id))).toBe(true)
    })
  })
})
