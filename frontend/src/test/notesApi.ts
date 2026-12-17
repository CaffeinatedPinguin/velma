import type {
  NoteListResponse,
  NoteRequest,
  NoteResponse,
  PageResponseNoteListResponse,
  PageResponseNoteResponse,
} from '../shared/api/generated/types'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { person } from './personSession'
import { TAGS, TAG_HOME, TAGS_PATH, tagPage } from './tagsApi'

export const ME_PATH = ['', 'api', 'v1', 'me'].join('/')
export const NOTES_PATH = ['', 'api', 'v1', 'notes'].join('/')
export const NOTE_LISTS_PATH = ['', 'api', 'v1', 'note-lists'].join('/')

export const NOTE_LIST_WORK_ID = '11111111-1111-4111-8111-111111111111'
export const NOTE_LIST_HOME_ID = '22222222-2222-4222-8222-222222222222'
export const NOTE_1_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
export const NOTE_2_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
export const NOTE_ARCHIVED_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'

export const LISTS: readonly NoteListResponse[] = [
  { id: NOTE_LIST_WORK_ID, name: 'Praca', position: 1 },
  { id: NOTE_LIST_HOME_ID, name: 'Dom', position: 2 },
]

function note(
  overrides: Partial<NoteResponse> & Pick<NoteResponse, 'id' | 'content'>,
): NoteResponse {
  return {
    title: null,
    listId: null,
    tagIds: [],
    pinned: false,
    archived: false,
    createdAt: '2026-12-01T08:00:00Z',
    updatedAt: '2026-12-10T08:00:00Z',
    ...overrides,
  }
}

export const NOTE_WORK = note({
  id: NOTE_1_ID,
  title: 'Plan na kwartał',
  content: 'Cele: wdrożyć przypomnienia i uporządkować tagi',
  listId: NOTE_LIST_WORK_ID,
  tagIds: [TAG_HOME.id],
  pinned: true,
  updatedAt: '2026-12-15T08:00:00Z',
})

export const NOTE_INBOX = note({
  id: NOTE_2_ID,
  title: 'Lista zakupów',
  content: 'mleko, chleb, kawa',
  updatedAt: '2026-12-14T08:00:00Z',
})

export const NOTE_ARCHIVED = note({
  id: NOTE_ARCHIVED_ID,
  title: 'Stary plan',
  content: 'Cele na Q1',
  archived: true,
  updatedAt: '2026-11-03T08:00:00Z',
})

export const INITIAL_NOTES: readonly NoteResponse[] = [NOTE_WORK, NOTE_INBOX, NOTE_ARCHIVED]

export interface NotesState {
  notes: NoteResponse[]
}

export interface NotesApi {
  readonly state: NotesState
  readonly respond: ApiResponder
}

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

function listPage(items: readonly NoteListResponse[]): PageResponseNoteListResponse {
  return { items: [...items], page: 0, size: 100, totalElements: items.length, totalPages: 1 }
}

function detailReply(state: NotesState, id: string): ApiReply {
  const found = state.notes.find((item) => item.id === id)
  if (found === undefined) {
    return {
      status: 404,
      data: { status: 404, code: 'note_not_found', detail: '', params: {}, errors: [] },
    }
  }
  return { status: 200, data: found }
}

function sortNotes(items: readonly NoteResponse[], sort: string | undefined): NoteResponse[] {
  const sorted = [...items].sort((left, right) => {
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
  return sorted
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
  const created = note({
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    title: body.title ?? null,
    content: body.content,
    listId: body.listId ?? null,
    tagIds: body.tagIds ?? [],
  })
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
    content: body.content,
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
  if (target.suffix === '') {
    return routePlainNote(state, request, target.id)
  }
  return null
}

export function createNotesApi(initial: readonly NoteResponse[] = INITIAL_NOTES): NotesApi {
  const state: NotesState = { notes: [...initial] }
  const respond: ApiResponder = (request) => {
    const key = apiKey(request.method, request.url)
    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: person() }
    }
    if (key === apiKey('GET', NOTE_LISTS_PATH)) {
      return { status: 200, data: listPage(LISTS) }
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
    return routeNoteRequest(state, request) ?? { status: 204 }
  }
  return { state, respond }
}

export function jsonBody(request: ApiRequest | undefined): Record<string, unknown> {
  if (request === undefined) {
    throw new Error('Missing request')
  }
  return JSON.parse(String(request.data)) as Record<string, unknown>
}
