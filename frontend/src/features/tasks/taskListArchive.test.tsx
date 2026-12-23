import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiReply } from '../../test/apiAdapter'
import {
  LIST_ARCHIVED,
  LIST_HOME,
  internalFailure,
  taskListPath,
  taskListsResponder,
} from '../../test/taskListsApi'
import { openListMenu, setUpTaskListsScreen } from '../../test/taskListsScreen'
import { renderApp } from '../../test/renderApp'

setUpTaskListsScreen()

const ARCHIVE_ERROR = 'Nie udało się zmienić stanu listy.'

function patchRequests(requests: ReturnType<typeof mockApi>) {
  return requests.filter((request) => request.method === 'PATCH')
}

async function startPendingArchive(): Promise<{
  requests: ReturnType<typeof mockApi>
  release: () => void
}> {
  let release: (() => void) | undefined
  const base = taskListsResponder()
  const requests = mockApi((request) => {
    if (request.method === 'PATCH' && request.url === taskListPath(LIST_HOME.id)) {
      return new Promise<ApiReply>((resolve) => {
        release = () => {
          resolve({ status: 200, data: { ...LIST_HOME, archived: true } })
        }
      })
    }

    return base(request)
  })

  renderApp('/lists')
  await screen.findAllByText('Praca')
  openListMenu('Dom')
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Archiwizuj' }))
  await waitFor(() => {
    expect(patchRequests(requests)).toHaveLength(1)
  })

  return { requests, release: () => release?.() }
}

async function renderArchiveFailure(): Promise<ReturnType<typeof mockApi>> {
  let fail = true
  const base = taskListsResponder()
  const requests = mockApi((request) => {
    const archives = request.url === taskListPath(LIST_HOME.id)
    const restores = request.url === taskListPath(LIST_ARCHIVED.id)

    if (request.method === 'PATCH' && (archives || restores)) {
      if (fail) {
        fail = false

        return internalFailure()
      }

      const data = archives
        ? { ...LIST_HOME, archived: true }
        : { ...LIST_ARCHIVED, archived: false }

      return { status: 200, data }
    }

    return base(request)
  })

  renderApp('/lists')
  await screen.findAllByText('Praca')

  return requests
}

describe('an archive in flight', () => {
  it('disables the next archive and restore instead of dropping it silently', async () => {
    const { requests, release } = await startPendingArchive()

    openListMenu('Praca')
    const archive = await screen.findByRole('menuitem', { name: 'Archiwizuj' })

    expect(archive.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(archive)
    expect(patchRequests(requests)).toHaveLength(1)

    const archived = screen.getByRole('region', { name: 'Zarchiwizowane' })

    fireEvent.click(within(archived).getByRole('button', { name: 'Zarchiwizowane' }))
    const restore = await within(archived).findByRole<HTMLButtonElement>('button', {
      name: 'Przywróć',
    })

    expect(restore.disabled).toBe(true)

    release()
    await waitFor(() => {
      expect(restore.disabled).toBe(false)
    })
  })
})

describe('a failed archive or restore', () => {
  it('shows the archive alert and retries the same archive', async () => {
    const requests = await renderArchiveFailure()

    openListMenu('Dom')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Archiwizuj' }))

    expect(await screen.findByText(ARCHIVE_ERROR)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ponów' }))
    await waitFor(() => {
      expect(patchRequests(requests)).toHaveLength(2)
    })
    expect(JSON.parse(patchRequests(requests)[1]?.data as string)).toEqual({ archived: true })
    await waitFor(() => {
      expect(screen.queryByText(ARCHIVE_ERROR)).toBeNull()
    })
  })

  it('shows the archive alert and retries the same restore', async () => {
    const requests = await renderArchiveFailure()
    const archived = screen.getByRole('region', { name: 'Zarchiwizowane' })

    fireEvent.click(within(archived).getByRole('button', { name: 'Zarchiwizowane' }))
    fireEvent.click(await within(archived).findByRole('button', { name: 'Przywróć' }))

    expect(await screen.findByText(ARCHIVE_ERROR)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ponów' }))
    await waitFor(() => {
      expect(patchRequests(requests)).toHaveLength(2)
    })
    expect(JSON.parse(patchRequests(requests)[1]?.data as string)).toEqual({ archived: false })
  })
})
