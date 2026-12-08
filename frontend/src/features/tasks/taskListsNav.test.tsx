import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TOUCH_TARGET_REM } from '../../shared/ui'
import { mockApi } from '../../test/apiAdapter'
import { internalFailure, taskListsResponder } from '../../test/taskListsApi'
import { setUpTaskListsScreen } from '../../test/taskListsScreen'
import { renderApp } from '../../test/renderApp'
import { PHONE_WIDTH, viewport } from '../../test/viewport'

setUpTaskListsScreen()

describe('the touch targets on the phone', () => {
  it('gives the navigation entries in the More sheet the touch target', async () => {
    viewport(PHONE_WIDTH)
    mockApi(taskListsResponder())
    renderApp('/')

    fireEvent.click(await screen.findByRole('button', { name: 'Więcej' }))
    const sheet = await screen.findByRole('dialog', { name: 'Więcej' })
    const inbox = await within(sheet).findByRole('link', { name: 'Skrzynka' })
    expect(inbox.style.minHeight).toBe(TOUCH_TARGET_REM)
    expect(within(sheet).getByRole('link', { name: 'Nowa lista' }).style.minHeight).toBe(
      TOUCH_TARGET_REM,
    )
  })

  it('gives the reload of failed lists the touch target', async () => {
    viewport(PHONE_WIDTH)
    const healthy = taskListsResponder()
    mockApi((request) =>
      request.url.includes('task-lists') ? internalFailure() : healthy(request),
    )
    renderApp('/')

    fireEvent.click(await screen.findByRole('button', { name: 'Więcej' }))
    const sheet = await screen.findByRole('dialog', { name: 'Więcej' })
    const retry = await within(sheet).findByRole('button', { name: 'Wczytaj listy ponownie' })
    expect(retry.style.minHeight).toBe(TOUCH_TARGET_REM)
  })

  it('gives the archived actions the touch target', async () => {
    viewport(PHONE_WIDTH)
    mockApi(taskListsResponder())
    renderApp('/lists')

    const archived = await screen.findByRole('region', { name: 'Zarchiwizowane' })
    fireEvent.click(within(archived).getByRole('button', { name: 'Zarchiwizowane' }))
    const restore = await within(archived).findByRole('button', { name: 'Przywróć' })
    expect(restore.style.minHeight).toBe(TOUCH_TARGET_REM)
  })
})

describe('the new list entry in the navigation', () => {
  it('opens the editor on the lists page and drops the search param on close', async () => {
    mockApi(taskListsResponder())
    const { router } = renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Moje listy' })
    fireEvent.click(within(nav).getByRole('link', { name: 'Nowa lista' }))
    const dialog = await screen.findByRole('dialog', { name: 'Nowa lista' })
    expect(router.state.location.pathname).toBe('/lists')
    expect(router.state.location.search).toEqual({ new: '1' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Anuluj' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Nowa lista' })).toBeNull()
    })
    await waitFor(() => {
      expect(router.state.location.search).toEqual({})
    })
  })
})

describe('the new list search', () => {
  it('links to the search declaratively, so the address carries the request', async () => {
    mockApi(taskListsResponder())
    renderApp('/lists')
    const nav = await screen.findByRole('navigation', { name: 'Moje listy' })
    const link = within(nav).getByRole('link', { name: 'Nowa lista' })
    // The router's default serializer JSON-encodes a parseable string, so the
    // href is `/lists?new=%221%22`; a bare `/lists` would lose the request.
    expect(link.getAttribute('href')?.startsWith('/lists?new=')).toBe(true)
  })

  it('closes the navigation editor on Back', async () => {
    mockApi(taskListsResponder())
    const { router } = renderApp('/lists')

    const nav = await screen.findByRole('navigation', { name: 'Moje listy' })
    fireEvent.click(within(nav).getByRole('link', { name: 'Nowa lista' }))
    await screen.findByRole('dialog', { name: 'Nowa lista' })
    expect(router.state.location.search).toEqual({ new: '1' })

    act(() => {
      router.history.back()
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Nowa lista' })).toBeNull()
    })
    expect(router.state.location.search).toEqual({})
  })
})

describe('the new list entry markup', () => {
  it('is one router link styled like its neighbours, not a link around a nav item', async () => {
    mockApi(taskListsResponder())
    renderApp('/lists')
    const nav = await screen.findByRole('navigation', { name: 'Moje listy' })
    const link = within(nav).getByRole('link', { name: 'Nowa lista' })
    const sibling = within(nav).getByRole('link', { name: 'Skrzynka' })

    expect(link.getAttribute('href')).toContain('new=')
    // The NavLink root is the anchor itself: it carries the same root classes
    // as the other entries, and nothing nested is a link or a navigation area.
    expect([...link.classList]).toEqual(expect.arrayContaining([...sibling.classList]))
    expect(within(link).queryByRole('link')).toBeNull()
    expect(link.querySelector('nav, [role="navigation"]')).toBeNull()
  })
})

describe('the new list search removal', () => {
  it('closes the navigation editor when the page loses the search request', async () => {
    mockApi(taskListsResponder())
    const { router } = renderApp('/lists?new=1')
    await screen.findByRole('dialog', { name: 'Nowa lista' })

    await act(async () => {
      await router.navigate({ to: '/lists', search: {} })
    })
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Nowa lista' })).toBeNull()
    })
  })
})
