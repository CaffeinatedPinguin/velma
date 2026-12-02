// This file is generated, do not edit.
// Source: api/openapi/public.json

export const contract = {
  getLoginOptions: { method: 'get', path: '/api/v1/auth/options' },
  getMe: { method: 'get', path: '/api/v1/me' },
  listMySessions: { method: 'get', path: '/api/v1/me/sessions' },
  logInLocally: { method: 'post', path: '/api/v1/auth/login' },
  revokeMyOtherSessions: { method: 'delete', path: '/api/v1/me/sessions' },
  revokeMySession: { method: 'delete', path: '/api/v1/me/sessions/{id}' },
} as const

export type OperationId = keyof typeof contract
