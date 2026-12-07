import type { QueryClient } from '@tanstack/react-query'
import { fireEvent, screen } from '@testing-library/react'
import { expect } from 'vitest'
import type { GetLanguageResponse } from '../shared/api/generated/types'
import { apiKey, mockApi } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { renderApp } from './renderApp'
import type { RenderedApp } from './renderApp'
import { OCCURRENCES_PATH, TASKS_PATH, taskPage } from './tasksApi'

const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
const LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')
const SESSIONS_PATH = ['', 'api', 'v1', 'me', 'sessions'].join('/')
const SETTINGS_PATH = ['', 'api', 'v1', 'notification-settings'].join('/')
export const PUSHOVER_PATH = `${SETTINGS_PATH}/pushover`
export const TEST_PATH = `${PUSHOVER_PATH}/test`

export const SAVED_TOKEN = 'app-token'
export const SAVED_USER_KEY = 'user-key'

const PERSON = {
  id: '3f1d1c4e-0000-4000-8000-000000000001',
  displayName: 'Anna',
  loginMethod: 'LOCAL',
  timeZone: 'Europe/Warsaw',
  language: 'PL',
}

const SESSION = {
  id: 'current',
  createdAt: '2026-01-02T03:04:00Z',
  lastUsedAt: '2026-01-02T05:06:00Z',
  ipAddress: '203.0.113.10',
  userAgent: 'Firefox · Windows',
  current: true,
}

type ApiLanguage = NonNullable<GetLanguageResponse['language']>

export interface SettingsState {
  available: boolean
  configured: boolean
  language: ApiLanguage
  testReply: ApiReply
}

// The rest of `/settings`: profile, language, zone, sessions and the task queries
// the shell issues. The notification block only needs the endpoints below.
function baseReply(request: ApiRequest, state: SettingsState): ApiReply | undefined {
  const key = apiKey(request.method, request.url)
  if (key === apiKey('GET', ME_PATH)) {
    return { status: 200, data: { ...PERSON, language: state.language } }
  }
  if (key === apiKey('GET', LANGUAGE_PATH)) {
    return { status: 200, data: { effectiveLanguage: state.language, language: null } }
  }
  if (key === apiKey('GET', TIME_ZONE_PATH)) {
    return { status: 200, data: { effectiveZone: 'Europe/Warsaw', zone: null } }
  }
  if (key === apiKey('GET', SESSIONS_PATH)) {
    return { status: 200, data: [SESSION] }
  }
  if (key === apiKey('GET', TASKS_PATH)) {
    return { status: 200, data: taskPage([]) }
  }
  if (key === apiKey('GET', OCCURRENCES_PATH)) {
    return { status: 200, data: [] }
  }
  return undefined
}

function settingsReply(request: ApiRequest, state: SettingsState): ApiReply | undefined {
  const key = apiKey(request.method, request.url)
  if (key === apiKey('GET', SETTINGS_PATH)) {
    return { status: 200, data: { available: state.available, configured: state.configured } }
  }
  if (key === apiKey('PUT', PUSHOVER_PATH)) {
    state.configured = true
    return { status: 200, data: { available: state.available, configured: true } }
  }
  if (key === apiKey('DELETE', PUSHOVER_PATH)) {
    state.configured = false
    return { status: 204 }
  }
  if (key === apiKey('POST', TEST_PATH)) {
    return state.testReply
  }
  return undefined
}

function respondWith(state: SettingsState): ApiResponder {
  return (request) => settingsReply(request, state) ?? baseReply(request, state) ?? { status: 204 }
}

export interface RenderedSettings extends RenderedApp {
  readonly requests: ApiRequest[]
}

export async function renderSettings(state: SettingsState): Promise<RenderedSettings> {
  const requests = mockApi(respondWith(state))
  const app = renderApp('/settings')
  expect(await screen.findByText('Pushover')).toBeTruthy()
  return { requests, ...app }
}

export function hasRequest(requests: readonly ApiRequest[], method: string, url: string): boolean {
  return requests.some((request) => request.method === method && request.url === url)
}

export function readyState(overrides: Partial<SettingsState> = {}): SettingsState {
  return {
    available: true,
    configured: false,
    language: 'PL',
    testReply: { status: 204 },
    ...overrides,
  }
}

function storedValues(): string {
  const values: string[] = []
  for (let index = 0; index < localStorage.length; index += 1) {
    values.push(localStorage.getItem(localStorage.key(index) ?? '') ?? '')
  }
  return values.join(' ')
}

export function fillKeys(): void {
  fireEvent.change(screen.getByLabelText('Token aplikacji'), {
    target: { value: SAVED_TOKEN },
  })
  fireEvent.change(screen.getByLabelText('Klucz użytkownika'), {
    target: { value: SAVED_USER_KEY },
  })
}

export function expectEmptyFields(): void {
  expect(screen.getByLabelText<HTMLInputElement>('Token aplikacji').value).toBe('')
  expect(screen.getByLabelText<HTMLInputElement>('Klucz użytkownika').value).toBe('')
}

export function expectSavedRequest(requests: readonly ApiRequest[]): void {
  expect(requests).toContainEqual(
    expect.objectContaining({
      method: 'PUT',
      url: PUSHOVER_PATH,
      params: undefined,
      data: JSON.stringify({ applicationToken: SAVED_TOKEN, userKey: SAVED_USER_KEY }),
    }),
  )
}

export function expectKeysNotStored(queryClient: QueryClient): void {
  const cached = queryClient
    .getQueryCache()
    .getAll()
    .map((query) => query.state.data)
  expect(JSON.stringify(cached)).not.toContain(SAVED_TOKEN)
  expect(JSON.stringify(cached)).not.toContain(SAVED_USER_KEY)
  expect(storedValues()).not.toContain(SAVED_TOKEN)
  expect(storedValues()).not.toContain(SAVED_USER_KEY)
}

export function actionRow(name: string): HTMLElement {
  const row = screen.getByRole('button', { name }).parentElement
  if (row === null) {
    throw new Error('the button has no row')
  }
  return row
}

export function expectNoticeBelowButtons(button: string, text: string): void {
  const notice = screen.getByText(text)
  expect(actionRow(button).compareDocumentPosition(notice)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
}
