import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import { taskListsResponder } from '../../test/taskListsApi'
import { setUpTaskListsScreen } from '../../test/taskListsScreen'
import { renderApp } from '../../test/renderApp'

setUpTaskListsScreen()

describe('the new list entry in the navigation', () => {
  it('opens the editor on the lists page and drops the search param on close', async () => {
    mockApi(taskListsResponder())
    const { router } = renderApp('/')

    const nav = await screen.findByRole('navigation', { name: 'Moje listy' })

    fireEvent.click(within(nav).getByRole('link', { name: 'Nowa lista' }))
    const dialog = await screen.findByRole('dialog', { name: 'Nowa lista' })

    expect(router.state.location.pathname).toBe('/lists')
    expect(router.state.location.search).toEqual({ new: '1' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Zamknij' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Nowa lista' })).toBeNull()
    })
    await waitFor(() => {
      expect(router.state.location.search).toEqual({})
    })
  })
})

describe('the new list search', () => {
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
