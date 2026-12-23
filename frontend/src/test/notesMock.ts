import type {
  NoteRequest,
  NoteResponse,
  PageResponseNoteResponse,
} from '../shared/api/generated/types'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { errorReply, listNotesReply, NOTE_LISTS_PATH, routeNoteListRequest } from './notesListsMock'
import type { NotesState } from './notesListsMock'
import { person } from './personSession'
import { TAGS, TAGS_PATH, tagPage } from './tagsApi'

export { NOTE_LISTS_PATH }
export type { NotesState }

export const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
export const NOTES_PATH = ['', 'api', 'v1', 'notes'].join('/')

function notePage(
  items: readonly NoteResponse[],
  page: number,
  size: number,
  total: number,
): PageResponseNoteResponse {
  return {
    items: [...items],
    page,
    size,
    totalElements: total,
    totalPages: Math.ceil(total / Math.max(size, 1)),
  }
}

function detailReply(state: NotesState, id: string): ApiReply {
  const found = state.notes.find((item) => item.id === id)

  if (found === undefined) {
    return errorReply(404, 'note_not_found')
  }

  return { status: 200, data: found }
}

function sortNotes(items: readonly NoteResponse[], sort: string | undefined): NoteResponse[] {
  return [...items].sort((left, right) => {
    if (left.pinned !== right.pinned) {
      return left.pinned ? -1 : 1
    }

    if (sort === 'title,asc') {
      return (left.title ?? '').localeCompare(right.title ?? '')
    }

    if (sort === 'createdAt,asc') {
      return left.createdAt.localeCompare(right.createdAt)
    }

    return right.updatedAt.localeCompare(left.updatedAt)
  })
}

function matchesScopeParams(item: NoteResponse, params: Record<string, unknown>): boolean {
  if (params.inbox === true && item.listId !== null && item.listId !== undefined) {
    return false
  }

  return typeof params.listId !== 'string' || item.listId === params.listId
}

function matchesListParams(item: NoteResponse, params: Record<string, unknown>): boolean {
  if (item.archived !== (params.archived === true)) {
    return false
  }

  if (params.pinned === true && !item.pinned) {
    return false
  }

  if (typeof params.updatedAfter === 'string' && item.updatedAt < params.updatedAfter) {
    return false
  }

  return matchesScopeParams(item, params)
}

function listReply(state: NotesState, request: ApiRequest): ApiReply {
  const params = (request.params ?? {}) as Record<string, unknown>
  const filtered = state.notes.filter((item) => matchesListParams(item, params))
  const sorted = sortNotes(filtered, params.sort as string | undefined)
  const page = typeof params.page === 'number' ? params.page : 0
  const size = typeof params.size === 'number' ? params.size : 50
  const start = page * size

  return {
    status: 200,
    data: notePage(sorted.slice(start, start + size), page, size, sorted.length),
  }
}

function createReply(state: NotesState, request: ApiRequest): ApiReply {
  const body = JSON.parse(String(request.data)) as NoteRequest
  const created: NoteResponse = {
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    title: body.title ?? null,
    content: body.content ?? '',
    listId: body.listId ?? null,
    tagIds: body.tagIds ?? [],
    pinned: false,
    archived: false,
    createdAt: '2026-12-01T08:00:00Z',
    updatedAt: '2026-12-10T08:00:00Z',
  }

  state.notes = [...state.notes, created]

  return { status: 201, data: created }
}

function updateReply(state: NotesState, id: string, request: ApiRequest): ApiReply {
  const body = JSON.parse(String(request.data)) as NoteRequest
  const current = state.notes.find((item) => item.id === id)

  if (current === undefined) {
    return detailReply(state, id)
  }

  const updated: NoteResponse = {
    ...current,
    title: body.title ?? null,
    content: body.content ?? '',
    tagIds: body.tagIds ?? [],
    updatedAt: '2026-12-16T08:00:00Z',
  }

  state.notes = state.notes.map((item) => (item.id === id ? updated : item))

  return { status: 200, data: updated }
}

function patchReply(state: NotesState, id: string, request: ApiRequest): ApiReply {
  const body = JSON.parse(String(request.data)) as { pinned?: boolean; archived?: boolean }
  const current = state.notes.find((item) => item.id === id)

  if (current === undefined) {
    return detailReply(state, id)
  }

  const updated: NoteResponse = {
    ...current,
    pinned: body.pinned ?? current.pinned,
    archived: body.archived ?? current.archived,
  }

  state.notes = state.notes.map((item) => (item.id === id ? updated : item))

  return { status: 200, data: updated }
}

function appendReply(state: NotesState, id: string, request: ApiRequest): ApiReply {
  const body = JSON.parse(String(request.data)) as { content: string }
  const current = state.notes.find((item) => item.id === id)

  if (current === undefined) {
    return detailReply(state, id)
  }

  const start = Array.from(current.content).length + 2
  const updated: NoteResponse = {
    ...current,
    content: `${current.content}\n\n${body.content}`,
    updatedAt: '2026-12-16T09:00:00Z',
  }

  state.notes = state.notes.map((item) => (item.id === id ? updated : item))

  return { status: 200, data: { note: updated, appendedContentStart: start } }
}

function deleteReply(state: NotesState, id: string): ApiReply {
  state.notes = state.notes.filter((item) => item.id !== id)

  return { status: 204 }
}

function moveNoteReply(state: NotesState, id: string, request: ApiRequest): ApiReply {
  const body = JSON.parse(String(request.data)) as { listId: string | null }
  const current = state.notes.find((item) => item.id === id)

  if (current === undefined) {
    return detailReply(state, id)
  }

  if (current.archived) {
    return errorReply(409, 'note_archived')
  }

  const targetId = body.listId ?? null

  if (targetId !== null && !state.lists.some((list) => list.id === targetId)) {
    return errorReply(404, 'note_list_not_found')
  }

  const updated: NoteResponse = { ...current, listId: targetId }

  state.notes = state.notes.map((item) => (item.id === id ? updated : item))

  return { status: 200, data: updated }
}

function noteDetailRequest(request: ApiRequest): { id: string; suffix: string } | null {
  if (!request.url.startsWith(`${NOTES_PATH}/`)) {
    return null
  }

  const rest = request.url.slice(NOTES_PATH.length + 1)
  const [id = '', suffix = ''] = rest.split('/')

  return { id, suffix }
}

function routePlainNote(state: NotesState, request: ApiRequest, id: string): ApiReply | null {
  if (request.method === 'GET') {
    return detailReply(state, id)
  }

  if (request.method === 'PUT') {
    return updateReply(state, id, request)
  }

  if (request.method === 'PATCH') {
    return patchReply(state, id, request)
  }

  if (request.method === 'DELETE') {
    return deleteReply(state, id)
  }

  return null
}

function routeNoteRequest(state: NotesState, request: ApiRequest): ApiReply | null {
  const target = noteDetailRequest(request)

  if (target === null) {
    return null
  }

  if (target.suffix === 'append') {
    return request.method === 'POST' ? appendReply(state, target.id, request) : null
  }

  if (target.suffix === 'list') {
    return request.method === 'PUT' ? moveNoteReply(state, target.id, request) : null
  }

  if (target.suffix === '') {
    return routePlainNote(state, request, target.id)
  }

  return null
}

function routeKnownRequest(
  state: NotesState,
  request: ApiRequest,
  nextId: () => string,
): ApiReply | null {
  const key = apiKey(request.method, request.url)

  if (key === apiKey('GET', ME_PATH)) {
    return { status: 200, data: person() }
  }

  if (key === apiKey('GET', NOTE_LISTS_PATH)) {
    return listNotesReply(state, request)
  }

  if (key === apiKey('GET', TAGS_PATH)) {
    return { status: 200, data: tagPage(TAGS) }
  }

  if (key === apiKey('GET', NOTES_PATH)) {
    return listReply(state, request)
  }

  if (key === apiKey('POST', NOTES_PATH)) {
    return createReply(state, request)
  }

  return routeNoteListRequest(state, request, nextId)
}

export function createNotesResponder(state: NotesState): ApiResponder {
  let listCounter = 0
  const nextListId = (): string => {
    listCounter += 1

    return `99999999-9999-4999-8999-${String(listCounter).padStart(12, '0')}`
  }

  return (request) => {
    const reply = routeKnownRequest(state, request, nextListId)

    if (reply !== null) {
      return reply
    }

    return routeNoteRequest(state, request) ?? { status: 204 }
  }
}
