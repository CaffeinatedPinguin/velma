import type {
  NoteListResponse,
  NoteResponse,
  PageResponseNoteListResponse,
} from '../shared/api/generated/types'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest } from './apiAdapter'

export const NOTE_LISTS_PATH = ['', 'api', 'v1', 'note-lists'].join('/')

export interface NotesState {
  notes: NoteResponse[]
  lists: NoteListResponse[]
}

function listPage(
  items: readonly NoteListResponse[],
  page = 0,
  size = 100,
  total = items.length,
): PageResponseNoteListResponse {
  return {
    items: [...items],
    page,
    size,
    totalElements: total,
    totalPages: Math.ceil(total / Math.max(size, 1)),
  }
}

function sortedLists(lists: readonly NoteListResponse[]): NoteListResponse[] {
  return [...lists].sort((left, right) => left.position - right.position)
}

function renumberLists(lists: readonly NoteListResponse[]): NoteListResponse[] {
  return lists.map((list, index) => ({ ...list, position: index + 1 }))
}

export function errorReply(status: number, code: string): ApiReply {
  return { status, data: { status, code, detail: '', params: {}, errors: [] } }
}

interface NoteListTarget {
  readonly id: string
  readonly suffix: string
}

function noteListTarget(request: ApiRequest): NoteListTarget | null {
  if (!request.url.startsWith(`${NOTE_LISTS_PATH}/`)) {
    return null
  }

  const rest = request.url.slice(NOTE_LISTS_PATH.length + 1)
  const [id = '', suffix = ''] = rest.split('/')

  return { id, suffix }
}

function createListReply(state: NotesState, request: ApiRequest, nextId: () => string): ApiReply {
  const body = JSON.parse(String(request.data)) as { name: string }
  const list: NoteListResponse = {
    id: nextId(),
    name: body.name.trim(),
    position: state.lists.length + 1,
    encrypted: false,
  }

  state.lists = [...state.lists, list]

  return { status: 201, data: list }
}

function moveListReply(state: NotesState, id: string, request: ApiRequest): ApiReply {
  const body = JSON.parse(String(request.data)) as { targetPosition: number }
  const sorted = sortedLists(state.lists)
  const from = sorted.findIndex((list) => list.id === id)

  if (from < 0) {
    return errorReply(404, 'note_list_not_found')
  }

  if (body.targetPosition < 1) {
    return errorReply(400, 'note_list_position_invalid')
  }

  const to = Math.min(body.targetPosition, sorted.length) - 1
  const next = [...sorted]
  const [moved] = next.splice(from, 1)

  if (moved !== undefined) {
    next.splice(to, 0, moved)
  }

  state.lists = renumberLists(next)

  return { status: 200, data: state.lists }
}

function updateListReply(state: NotesState, id: string, request: ApiRequest): ApiReply {
  const current = state.lists.find((list) => list.id === id)

  if (current === undefined) {
    return errorReply(404, 'note_list_not_found')
  }

  const body = JSON.parse(String(request.data)) as { name: string }
  const updated = { ...current, name: body.name.trim() }

  state.lists = state.lists.map((list) => (list.id === id ? updated : list))

  return { status: 200, data: updated }
}

function deleteListReply(state: NotesState, id: string): ApiReply {
  if (!state.lists.some((list) => list.id === id)) {
    return errorReply(404, 'note_list_not_found')
  }

  if (state.notes.some((note) => note.listId === id)) {
    return errorReply(409, 'note_list_not_empty')
  }

  state.lists = renumberLists(state.lists.filter((list) => list.id !== id))

  return { status: 204 }
}

function listDetailReply(state: NotesState, id: string): ApiReply {
  const found = state.lists.find((list) => list.id === id)

  if (found === undefined) {
    return errorReply(404, 'note_list_not_found')
  }

  return { status: 200, data: found }
}

function routeNoteListTarget(
  state: NotesState,
  request: ApiRequest,
  target: NoteListTarget,
): ApiReply | null {
  if (target.suffix === 'position' && request.method === 'PUT') {
    return moveListReply(state, target.id, request)
  }

  if (target.suffix !== '') {
    return null
  }

  if (request.method === 'GET') {
    return listDetailReply(state, target.id)
  }

  if (request.method === 'PUT') {
    return updateListReply(state, target.id, request)
  }

  if (request.method === 'DELETE') {
    return deleteListReply(state, target.id)
  }

  return null
}

export function routeNoteListRequest(
  state: NotesState,
  request: ApiRequest,
  nextId: () => string,
): ApiReply | null {
  if (apiKey(request.method, request.url) === apiKey('POST', NOTE_LISTS_PATH)) {
    return createListReply(state, request, nextId)
  }

  const target = noteListTarget(request)

  if (target === null) {
    return null
  }

  return routeNoteListTarget(state, request, target)
}

export function listNotesReply(state: NotesState, request: ApiRequest): ApiReply {
  const params = (request.params ?? {}) as Record<string, unknown>
  const page = typeof params.page === 'number' ? params.page : 0
  const size = typeof params.size === 'number' ? params.size : 100
  const all = sortedLists(state.lists)
  const start = page * size

  return {
    status: 200,
    data: listPage(all.slice(start, start + size), page, size, all.length),
  }
}
