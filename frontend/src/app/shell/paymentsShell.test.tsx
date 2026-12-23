import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { searchScopeFromPath } from '../../features/search'
import { DEFAULT_LANGUAGE } from '../../shared/i18n/language'
import { mockApi, restoreApi } from '../../test/apiAdapter'
import { DASHBOARD_PATH, dashboardServer, STATISTICS_PATH } from '../../test/paymentDashboardApi'
import { renderApp } from '../../test/renderApp'
import { tasksResponder } from '../../test/tasksApi'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../test/viewport'
import i18n from '../i18n'

beforeEach(async () => {
  await i18n.changeLanguage(DEFAULT_LANGUAGE)
  viewport(DESKTOP_WIDTH)
  // The payments screens ask for their month and statistics; the rest is the tasks server.
  const tasks = tasksResponder()
  const payments = dashboardServer({})

  mockApi((request) =>
    request.url === DASHBOARD_PATH || request.url === STATISTICS_PATH
      ? payments(request)
      : tasks(request),
  )
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

describe('desktop payments navigation', () => {
  it('shows the four payments entries with the current one marked', async () => {
    renderApp('/payments/services')

    const nav = await screen.findByRole('navigation', { name: 'Płatności' })

    for (const name of ['Płatności', 'Usługi', 'Metody płatności', 'Statystyki']) {
      expect(within(nav).getByRole('link', { name })).toBeTruthy()
    }

    expect(within(nav).getByRole('link', { name: 'Usługi' }).getAttribute('data-active')).toBe(
      'true',
    )
    expect(within(nav).getByRole('link', { name: 'Płatności' }).hasAttribute('data-active')).toBe(
      false,
    )
    expect(screen.queryByRole('link', { name: 'Nadchodzące' })).toBeNull()
  })

  it.each([
    ['/payments', 'Płatności'],
    ['/payments/settle', 'Płatności'],
    ['/payments/occurrences/abc', 'Płatności'],
    ['/payments/services/abc', 'Usługi'],
    ['/payments/methods', 'Metody płatności'],
    ['/payments/statistics', 'Statystyki'],
  ])('marks the right entry on %s', async (path, name) => {
    renderApp(path)
    const nav = await screen.findByRole('navigation', { name: 'Płatności' })

    expect(within(nav).getByRole('link', { name }).getAttribute('data-active')).toBe('true')
  })
})

describe('payments in the module switcher', () => {
  it('lists Payments in the module switcher and names it as the current module', async () => {
    renderApp('/payments')

    const switcher = await screen.findByRole('button', { name: 'Płatności — zmień moduł' })

    fireEvent.click(switcher)
    const item = await screen.findByRole('menuitem', { name: 'Płatności' })

    expect(item.getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('menuitem', { name: 'Zadania' }).hasAttribute('aria-current')).toBe(
      false,
    )
  })

  it('keeps the search field and the Add action on a payments page', async () => {
    renderApp('/payments/methods')

    expect(await screen.findByRole('searchbox')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Dodaj' })).toBeTruthy()
  })
})

describe('search on payments paths', () => {
  it('searches the tasks, because payments have no search scope', () => {
    for (const path of ['/payments', '/payments/services/abc', '/payments/statistics']) {
      expect(searchScopeFromPath(path)).toEqual(searchScopeFromPath('/today'))
    }
  })
})

describe('phone payments navigation', () => {
  it('opens the payments entries in the Lists sheet and closes it on a pick', async () => {
    viewport(PHONE_WIDTH)
    renderApp('/payments/methods')

    const footer = await screen.findByRole('contentinfo')
    const lists = within(footer).getByRole('button', { name: 'Listy' })

    expect(lists.hasAttribute('data-active')).toBe(true)
    fireEvent.click(lists)

    const sheet = await screen.findByRole('dialog', { name: 'Listy' })

    expect(
      within(sheet).getByRole('link', { name: 'Metody płatności' }).getAttribute('data-active'),
    ).toBe('true')
    expect(within(sheet).queryByRole('link', { name: 'Nadchodzące' })).toBeNull()
    fireEvent.click(within(sheet).getByRole('link', { name: 'Statystyki' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Listy' })).toBeNull()
    })
    expect(await screen.findByRole('heading', { name: 'Statystyki' })).toBeTruthy()
  })
})

describe('phone payments modules', () => {
  it('lists Payments among the modules of the More sheet', async () => {
    viewport(PHONE_WIDTH)
    renderApp('/payments')

    const footer = await screen.findByRole('contentinfo')

    fireEvent.click(within(footer).getByRole('button', { name: 'Więcej' }))
    const sheet = await screen.findByRole('dialog', { name: 'Więcej' })

    expect(within(sheet).getByRole('link', { name: 'Płatności' }).getAttribute('data-active')).toBe(
      'true',
    )
    expect(within(sheet).getByRole('link', { name: 'Zadania' }).hasAttribute('data-active')).toBe(
      false,
    )
  })

  it('gives the sheet entries a 44 px touch target', async () => {
    viewport(PHONE_WIDTH)
    renderApp('/payments')
    const footer = await screen.findByRole('contentinfo')

    fireEvent.click(within(footer).getByRole('button', { name: 'Listy' }))
    const sheet = await screen.findByRole('dialog', { name: 'Listy' })
    const link = within(sheet).getByRole('link', { name: 'Usługi' })

    expect(link.style.minHeight).toBe('var(--app-size-hit-min)')
  })
})
