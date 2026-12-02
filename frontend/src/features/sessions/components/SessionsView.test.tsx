import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { renderWithProviders } from '../../../test/providers'
import { formatSessionTime } from '../format'
import { SessionsStatus } from '../model'
import type { SessionSummary } from '../model'
import { SessionsView } from './SessionsView'

const TIME_ZONE = 'Asia/Tokyo'

const currentSession: SessionSummary = {
  id: 'current',
  createdAt: '2026-01-02T03:04:00Z',
  lastUsedAt: '2026-01-02T05:06:00Z',
  ipAddress: '203.0.113.10',
  userAgent: 'Firefox · Windows',
  current: true,
}

const otherSession: SessionSummary = {
  id: 'other',
  createdAt: '2026-01-01T09:00:00Z',
  lastUsedAt: '2026-01-02T04:00:00Z',
  ipAddress: '198.51.100.7',
  userAgent: 'Aplikacja · Android',
  current: false,
}

function renderSessions(overrides: Partial<Parameters<typeof SessionsView>[0]> = {}) {
  const onEndSession = vi.fn()
  const onEndOtherSessions = vi.fn()
  const result = renderWithProviders(
    <SessionsView
      status={SessionsStatus.READY}
      timeZone={TIME_ZONE}
      sessions={[currentSession, otherSession]}
      onEndSession={onEndSession}
      onEndOtherSessions={onEndOtherSessions}
      {...overrides}
    />,
  )
  return { ...result, onEndSession, onEndOtherSessions }
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
})

describe('SessionsView list', () => {
  it('marks the current session and offers an end action only for the other one', () => {
    const { onEndSession, onEndOtherSessions } = renderSessions()

    expect(screen.getByText('ta sesja')).toBeTruthy()
    expect(screen.getByText('Firefox · Windows')).toBeTruthy()
    expect(screen.getByText('Aplikacja · Android')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Zakończ sesję' })).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Zakończ sesję' }))
    expect(onEndSession).toHaveBeenCalledWith('other')

    fireEvent.click(screen.getByRole('button', { name: 'Wyloguj pozostałe sesje' }))
    expect(onEndOtherSessions).toHaveBeenCalledTimes(1)
  })

  it('keeps the end action and breaks a long user-agent without spaces', () => {
    const userAgent = 'x'.repeat(256)
    renderSessions({ sessions: [{ ...otherSession, userAgent }] })

    const text = screen.getByText(userAgent)
    expect(Number.parseFloat(text.style.minWidth)).toBe(0)
    expect(text.style.overflowWrap).toBe('anywhere')
    expect(screen.getByRole('button', { name: 'Zakończ sesję' })).toBeTruthy()
  })

  it('formats both timestamps in the time zone passed as a prop', () => {
    renderSessions()

    const created = formatSessionTime(currentSession.createdAt, 'pl', TIME_ZONE)
    const lastUsed = formatSessionTime(currentSession.lastUsedAt, 'pl', TIME_ZONE)
    expect(screen.getByText(`Utworzono: ${created}`)).toBeTruthy()
    expect(screen.getByText(`Ostatnia aktywność: ${lastUsed}`)).toBeTruthy()
    expect(screen.getByText('Adres IP 203.0.113.10')).toBeTruthy()
  })
})

describe('SessionsView loading, single and error states', () => {
  it('shows the loading state', () => {
    renderSessions({ status: SessionsStatus.LOADING, sessions: [] })

    expect(screen.getByText('Ładowanie sesji…')).toBeTruthy()
  })

  it('shows the only-session note when there are no other sessions', () => {
    renderSessions({ sessions: [currentSession] })

    expect(
      screen.getByText('To jedyna aktywna sesja, więc nie ma innych do zakończenia.'),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Zakończ sesję' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Wyloguj pozostałe sesje' })).toBeNull()
  })

  it('shows the error state and retries', () => {
    const onRetry = vi.fn()
    renderSessions({ status: SessionsStatus.ERROR, sessions: [], onRetry })

    expect(screen.getByText('Nie udało się wczytać sesji.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

describe('SessionsView translation and touch targets', () => {
  it('renders English texts after the language changes', async () => {
    await i18n.changeLanguage(Language.EN)
    renderSessions()

    expect(screen.getByRole('heading', { name: 'My sessions' })).toBeTruthy()
    expect(screen.getByText('this session')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'End session' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign out of other sessions' })).toBeTruthy()
  })

  it('gives every action a 44 px touch target', () => {
    renderSessions()

    for (const button of screen.getAllByRole('button')) {
      expect(button.style.minHeight).toBe('2.75rem')
      expect(Number.parseFloat(button.style.minHeight) * 16).toBeGreaterThanOrEqual(44)
    }
  })
})

describe('SessionsView English states', () => {
  it('renders the loading and error states in English', async () => {
    await i18n.changeLanguage(Language.EN)
    renderSessions({ status: SessionsStatus.LOADING, sessions: [] })
    expect(screen.getByText('Loading sessions…')).toBeTruthy()
    cleanup()
    renderSessions({ status: SessionsStatus.ERROR, sessions: [], onRetry: vi.fn() })
    expect(screen.getByText('Could not load the sessions.')).toBeTruthy()
  })

  it('renders the only-session note in English', async () => {
    await i18n.changeLanguage(Language.EN)
    renderSessions({ sessions: [currentSession] })
    expect(screen.getByText(/This is the only active session/)).toBeTruthy()
  })
})
