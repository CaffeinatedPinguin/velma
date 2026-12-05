// This file is generated, do not edit.
// Source: api/openapi/public.json

export const contract = {
  archiveTaskList: { method: 'patch', path: '/api/v1/task-lists/{id}' },
  createKanbanColumn: { method: 'post', path: '/api/v1/task-lists/{listId}/kanban-columns' },
  createTag: { method: 'post', path: '/api/v1/tags' },
  createTaskList: { method: 'post', path: '/api/v1/task-lists' },
  deleteKanbanColumn: { method: 'delete', path: '/api/v1/task-lists/{listId}/kanban-columns/{columnId}' },
  deleteTag: { method: 'delete', path: '/api/v1/tags/{id}' },
  deleteTaskList: { method: 'delete', path: '/api/v1/task-lists/{id}' },
  downloadFile: { method: 'get', path: '/api/v1/files/{fileId}' },
  getKanbanColumns: { method: 'get', path: '/api/v1/task-lists/{listId}/kanban-columns' },
  getLanguage: { method: 'get', path: '/api/v1/profile/language' },
  getLoginOptions: { method: 'get', path: '/api/v1/auth/options' },
  getMe: { method: 'get', path: '/api/v1/me' },
  getTag: { method: 'get', path: '/api/v1/tags/{id}' },
  getTags: { method: 'get', path: '/api/v1/tags' },
  getTaskList: { method: 'get', path: '/api/v1/task-lists/{id}' },
  getTaskLists: { method: 'get', path: '/api/v1/task-lists' },
  getTimeZone: { method: 'get', path: '/api/v1/profile/timezone' },
  listMySessions: { method: 'get', path: '/api/v1/me/sessions' },
  logInLocally: { method: 'post', path: '/api/v1/auth/login' },
  moveKanbanColumn: { method: 'put', path: '/api/v1/task-lists/{listId}/kanban-columns/{columnId}/position' },
  moveTaskList: { method: 'put', path: '/api/v1/task-lists/{id}/position' },
  resetLanguage: { method: 'delete', path: '/api/v1/profile/language' },
  resetTimeZone: { method: 'delete', path: '/api/v1/profile/timezone' },
  revokeMyOtherSessions: { method: 'delete', path: '/api/v1/me/sessions' },
  revokeMySession: { method: 'delete', path: '/api/v1/me/sessions/{id}' },
  setLanguage: { method: 'put', path: '/api/v1/profile/language' },
  setTimeZone: { method: 'put', path: '/api/v1/profile/timezone' },
  updateKanbanColumn: { method: 'put', path: '/api/v1/task-lists/{listId}/kanban-columns/{columnId}' },
  updateTag: { method: 'put', path: '/api/v1/tags/{id}' },
  updateTaskList: { method: 'put', path: '/api/v1/task-lists/{id}' },
} as const

export type OperationId = keyof typeof contract
