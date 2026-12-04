// This file is generated, do not edit.
// Source: api/openapi/public.json

export const contract = {
  createTag: { method: 'post', path: '/api/v1/tags' },
  deleteTag: { method: 'delete', path: '/api/v1/tags/{id}' },
  downloadFile: { method: 'get', path: '/api/v1/files/{fileId}' },
  getLanguage: { method: 'get', path: '/api/v1/profile/language' },
  getLoginOptions: { method: 'get', path: '/api/v1/auth/options' },
  getMe: { method: 'get', path: '/api/v1/me' },
  getTag: { method: 'get', path: '/api/v1/tags/{id}' },
  getTags: { method: 'get', path: '/api/v1/tags' },
  getTimeZone: { method: 'get', path: '/api/v1/profile/timezone' },
  listMySessions: { method: 'get', path: '/api/v1/me/sessions' },
  logInLocally: { method: 'post', path: '/api/v1/auth/login' },
  resetLanguage: { method: 'delete', path: '/api/v1/profile/language' },
  resetTimeZone: { method: 'delete', path: '/api/v1/profile/timezone' },
  revokeMyOtherSessions: { method: 'delete', path: '/api/v1/me/sessions' },
  revokeMySession: { method: 'delete', path: '/api/v1/me/sessions/{id}' },
  setLanguage: { method: 'put', path: '/api/v1/profile/language' },
  setTimeZone: { method: 'put', path: '/api/v1/profile/timezone' },
  updateTag: { method: 'put', path: '/api/v1/tags/{id}' },
} as const

export type OperationId = keyof typeof contract
