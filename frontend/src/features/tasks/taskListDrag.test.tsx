import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply } from '../../test/apiAdapter'
import { DragKey, pressDragKey, startKeyboardDrag, stubRowRects } from '../../test/taskListDrag'
import {
  CATALOG,
  LIST_HOME,
  LIST_WORK,
  ME_PATH,
  PERSON,
  hasRequest,
  internalFailure,
  sentBody,
  taskListPath,
  taskListsResponder,
} from '../../test/taskListsApi'
import { renderListsPage, setUpTaskListsScreen } from '../../test/taskListsScreen'
import { renderApp } from '../../test/renderApp'
import { setPrecisePointer } from '../../test/viewport'

setUpTaskListsScreen()

const DRAG_HINT = 'Przeciągnij ⋮⋮, aby zmienić kolejność'

function card(): HTMLElement {
  return screen.getByRole('region', { name: 'Listy' })
}

function rowNames(): string[] {
  return within(card())
    .getAllByRole('listitem')
    .map((row) => {
      const texts = Array.from(row.querySelectorAll('span')).map((span) => span.textContent)

      return texts.find((text) => text !== '⋮⋮') ?? ''
    })
}

function handleName(name: string): string {
  return `Przeciągnij listę „${name}”`
}

describe('the list drag handle', () => {
  it('appears with its hint only for a precise pointer', async () => {
    await renderListsPage()

    expect(screen.queryByRole('button', { name: handleName('Dom') })).toBeNull()
    expect(screen.queryByText(DRAG_HINT)).toBeNull()
  })

  it('names the list it drags and never appears in the inbox', async () => {
    setPrecisePointer(true)
    await renderListsPage()

    expect(screen.getByRole('button', { name: handleName('Dom') })).toBeTruthy()
    expect(screen.getByText(DRAG_HINT)).toBeTruthy()
    const inbox = within(card()).getByText('Skrzynka').closest('li')

    expect(inbox).not.toBeNull()
    expect(within(inbox as HTMLElement).queryByRole('button')).toBeNull()
  })
})

describe('dropping a list', () => {
  it('uses the position of the row it was dropped on, archived rows included', async () => {
    setPrecisePointer(true)
    const requests = await renderListsPage()

    stubRowRects()

    await startKeyboardDrag(handleName('Dom'))
    await pressDragKey(DragKey.UP)
    await pressDragKey(DragKey.DROP)

    await waitFor(() => {
      expect(hasRequest(requests, 'PUT', `${taskListPath(LIST_HOME.id)}/position`)).toBe(true)
    })
    expect(sentBody(requests, 'PUT')).toEqual({ targetPosition: LIST_WORK.position })
  })

  it('sends nothing when the row is dropped on its own place', async () => {
    setPrecisePointer(true)
    const requests = await renderListsPage()

    stubRowRects()

    await startKeyboardDrag(handleName('Dom'))
    await pressDragKey(DragKey.UP)
    await pressDragKey(DragKey.DOWN)
    await pressDragKey(DragKey.DROP)

    expect(requests.filter((request) => request.method === 'PUT')).toHaveLength(0)
  })
})

describe('a failed drop', () => {
  it('shows the new order while saving, then the saved order and the alert', async () => {
    let failMove: (() => void) | undefined
    const base = taskListsResponder()

    mockApi((request) => {
      if (request.method === 'PUT' && request.url === `${taskListPath(LIST_HOME.id)}/position`) {
        return new Promise<ApiReply>((resolve) => {
          failMove = () => {
            resolve(internalFailure())
          }
        })
      }

      return base(request)
    })
    setPrecisePointer(true)
    renderApp('/lists')
    await screen.findAllByText('Praca')
    stubRowRects()

    await startKeyboardDrag(handleName('Dom'))
    await pressDragKey(DragKey.UP)
    await pressDragKey(DragKey.DROP)

    await waitFor(() => {
      expect(rowNames()).toEqual(['Skrzynka', 'Dom', 'Praca'])
    })

    failMove?.()
    expect(await screen.findByText('Nie udało się zmienić kolejności list.')).toBeTruthy()
    expect(rowNames()).toEqual(['Skrzynka', ...CATALOG.active.map((list) => list.name)])
    expect(screen.getByRole('button', { name: 'Ponów zmianę kolejności' })).toBeTruthy()
  })
})

describe('the drag announcement', () => {
  it('is translated for the reader', async () => {
    const base = taskListsResponder()

    mockApi((request) =>
      request.url === ME_PATH
        ? { status: 200, data: { ...PERSON, language: 'EN' } }
        : base(request),
    )
    setPrecisePointer(true)
    renderApp('/lists')
    expect(await screen.findByRole('button', { name: 'Drag list “Dom”' })).toBeTruthy()
    stubRowRects()

    await startKeyboardDrag('Drag list “Dom”')
    await pressDragKey(DragKey.UP)

    await waitFor(() => {
      const liveRegion = document.querySelector('[aria-live="assertive"]')

      expect(liveRegion?.textContent ?? '').toContain('List “Dom” is over list “Praca”.')
    })
  })
})
