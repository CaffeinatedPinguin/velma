import type { QueryClient } from '@tanstack/react-query'
import { act, cleanup, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from './apiAdapter'
import { renderApp } from './renderApp'
import { SESSION, sessionSwitchResponder } from './sessionApi'
import type { SessionSwitch } from './sessionApi'
import { PERSON } from './taskListsApi'

function cachedAnswers(queryClient: QueryClient): string {
  const cached = queryClient.getQueryCache().getAll()

  return JSON.stringify(cached.map((query) => query.state.data))
}

async function waitForSettledProbes(queryClient: QueryClient): Promise<void> {
  await waitFor(() => {
    expect(queryClient.isFetching()).toBe(0)
  })
}

function returnToTheTab(): void {
  act(() => {
    window.dispatchEvent(new Event('visibilitychange'))
  })
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('a session replaced by another tab', () => {
  it('drops every answer of the previous person and opens the login screen', async () => {
    // given
    const session: SessionSwitch = { otherPerson: false, meCalls: 0 }

    mockApi(sessionSwitchResponder(session))
    const { router, queryClient } = renderApp('/settings')

    expect(await screen.findByText(PERSON.displayName)).toBeTruthy()
    await waitForSettledProbes(queryClient)
    await waitFor(() => {
      expect(cachedAnswers(queryClient)).toContain(SESSION.userAgent)
    })
    const probesBefore = session.meCalls

    // when the other tab signs in as somebody else and this tab is visible again
    session.otherPerson = true
    returnToTheTab()

    // then the tab takes the expired-session path of the session guard
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/login')
    })
    expect(session.meCalls).toBeGreaterThan(probesBefore)
    expect(router.state.location.search).toEqual({ redirectTo: '/settings', expired: '1' })
    expect(cachedAnswers(queryClient)).not.toContain(SESSION.userAgent)
  })
})

describe('a session that stays the same', () => {
  it('keeps the screen and the cache when the probe finds the same person', async () => {
    // given
    const session: SessionSwitch = { otherPerson: false, meCalls: 0 }

    mockApi(sessionSwitchResponder(session))
    const { router, queryClient } = renderApp('/settings')

    expect(await screen.findByText(PERSON.displayName)).toBeTruthy()
    await waitForSettledProbes(queryClient)
    const probesBefore = session.meCalls

    // when the tab is visible again
    returnToTheTab()

    // then the probe confirms the same person
    await waitFor(() => {
      expect(session.meCalls).toBeGreaterThan(probesBefore)
    })
    await waitForSettledProbes(queryClient)
    expect(router.state.location.pathname).toBe('/settings')
    expect(cachedAnswers(queryClient)).toContain(SESSION.userAgent)
  })
})
