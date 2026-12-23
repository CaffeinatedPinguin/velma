import { apiKey } from './apiAdapter'
import type { ApiReply, ApiResponder } from './apiAdapter'
import { ME_PATH, PERSON } from './taskListsApi'

const OPTIONS_PATH = ['', 'api', 'v1', 'auth', 'options'].join('/')
const PROFILE_LANGUAGE_PATH = ['', 'api', 'v1', 'profile', 'language'].join('/')
const PROFILE_TIME_ZONE_PATH = ['', 'api', 'v1', 'profile', 'timezone'].join('/')
const SESSIONS_PATH = ['', 'api', 'v1', 'me', 'sessions'].join('/')

const OTHER_PERSON = {
  ...PERSON,
  id: '3f1d1c4e-0000-4000-8000-000000000002',
  displayName: 'Borys',
}

// The open session the settings screen lists for the first person; its agent marks
// the cached answers that must not survive a replacement of the session.
export const SESSION = {
  id: 'current',
  createdAt: '2026-01-02T03:04:00Z',
  lastUsedAt: '2026-01-02T05:06:00Z',
  ipAddress: '203.0.113.10',
  userAgent: 'Firefox · Windows',
  current: true,
}

const REPLIES: Readonly<Record<string, ApiReply>> = {
  [apiKey('GET', OPTIONS_PATH)]: { status: 200, data: { local: true, oidc: true } },
  [apiKey('GET', PROFILE_LANGUAGE_PATH)]: {
    status: 200,
    data: { effectiveLanguage: 'PL', language: null },
  },
  [apiKey('GET', PROFILE_TIME_ZONE_PATH)]: {
    status: 200,
    data: { effectiveZone: 'Europe/Warsaw', zone: null },
  },
}

export interface SessionSwitch {
  otherPerson: boolean
  meCalls: number
}

// The session of the first person. `otherPerson` replaces it, as a sign-in in a
// second tab does; the replacement carries no session of the previous person.
export function sessionSwitchResponder(state: SessionSwitch): ApiResponder {
  return (request) => {
    const key = apiKey(request.method, request.url)

    if (key === apiKey('GET', ME_PATH)) {
      state.meCalls += 1

      return { status: 200, data: state.otherPerson ? OTHER_PERSON : PERSON }
    }

    if (key === apiKey('GET', SESSIONS_PATH)) {
      return { status: 200, data: state.otherPerson ? [] : [SESSION] }
    }

    return REPLIES[key] ?? { status: 200, data: [] }
  }
}
