import type { SessionSummary } from '../features/sessions/model'
import type { MeResponse } from '../shared/api/generated/types'

const PERSON: MeResponse = {
  id: '3f1d1c4e-0000-4000-8000-000000000001',
  displayName: 'Anna',
  loginMethod: 'LOCAL',
  mustChangePassword: false,
  timeZone: 'Europe/Warsaw',
  language: 'PL',
}

const SESSION: SessionSummary = {
  id: 'current',
  createdAt: '2026-01-02T03:04:00Z',
  lastUsedAt: '2026-01-02T05:06:00Z',
  ipAddress: '203.0.113.10',
  userAgent: 'Firefox · Windows',
  current: true,
}

/** The signed-in person; a test changes only the fields it cares about. */
export function person(overrides: Partial<MeResponse> = {}): MeResponse {
  return { ...PERSON, ...overrides }
}

/** The current session; a test changes only the fields it cares about. */
export function session(overrides: Partial<SessionSummary> = {}): SessionSummary {
  return { ...SESSION, ...overrides }
}
