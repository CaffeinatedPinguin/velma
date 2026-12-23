import { operationPath, serverClient } from '../../../shared/api'
import type {
  NoteAppendRequest,
  NoteAppendResponse,
  NoteArchivedFlagsRequest,
  NoteListResponse,
  NotePinnedFlagsRequest,
  NoteRequest,
  NoteResponse,
  PageResponseNoteListResponse,
  PageResponseNoteResponse,
  PageResponseTagResponse,
  TagResponse,
} from '../../../shared/api/generated/types'
import {
  NoteFilter,
  NoteScopeKind,
  NOTE_LIST_PAGE_SIZE,
  NOTE_PAGE_SIZE,
  NoteFlag,
  recentCutoff,
} from '../model'
import type { NoteListFilters, NoteScope } from '../model'
import {
  isEncryptedList,
  isEncryptedNote,
  isUnknownList,
  rememberLists,
  reveal,
  revealAll,
  seal,
} from './sealing'

const NOTES_PATH = operationPath('listNotes', {})
const NOTE_LISTS_PATH = operationPath('getNoteLists', {})
const TAGS_PATH = operationPath('getTags', {})

interface NoteQueryParams {
  page: number
  size: number
  archived: boolean
  sort: string
  pinned?: boolean
  updatedAfter?: string
  inbox?: boolean
  listId?: string
}

function scopeParams(scope: NoteScope): Pick<NoteQueryParams, 'inbox' | 'listId'> {
  if (scope.kind === NoteScopeKind.INBOX) {
    return { inbox: true }
  }

  if (scope.kind === NoteScopeKind.LIST) {
    return { listId: scope.listId }
  }

  return {}
}

function filterParams(filters: NoteListFilters): Partial<NoteQueryParams> {
  const params: Partial<NoteQueryParams> = {}

  if (filters.filter === NoteFilter.PINNED) {
    params.pinned = true
  }

  if (filters.filter === NoteFilter.RECENT) {
    params.updatedAfter = recentCutoff()
  }

  return params
}

export async function fetchNotesPage(
  scope: NoteScope,
  filters: NoteListFilters,
  page: number,
  size: number = NOTE_PAGE_SIZE,
): Promise<PageResponseNoteResponse> {
  const params: NoteQueryParams = {
    page,
    size,
    archived: filters.archived,
    sort: filters.sort,
    ...scopeParams(scope),
    ...filterParams(filters),
  }
  const response = await serverClient.get<PageResponseNoteResponse | null>(NOTES_PATH, { params })

  const found = response.data

  if (found === null) {
    return { items: [], page, size, totalElements: 0, totalPages: 0 }
  }

  return { ...found, items: await revealAll(found.items) }
}

/** Loads every page; used by the global append picker. */
export async function listAllNotes(
  scope: NoteScope,
  filters: NoteListFilters,
): Promise<NoteResponse[]> {
  const first = await fetchNotesPage(scope, filters, 0, NOTE_LIST_PAGE_SIZE)
  const notes = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await fetchNotesPage(scope, filters, page, NOTE_LIST_PAGE_SIZE)

    notes.push(...next.items)
  }

  return notes
}

export async function getNote(id: string): Promise<NoteResponse> {
  const response = await serverClient.get<NoteResponse>(operationPath('getNote', { id }))

  return reveal(response.data)
}

export async function learnList(listId: string | null | undefined): Promise<void> {
  if (isUnknownList(listId)) {
    await listNoteLists()
  }
}

export async function createNote(request: NoteRequest): Promise<NoteResponse> {
  await learnList(request.listId)
  const body = await seal(request, isEncryptedList(request.listId))
  const response = await serverClient.post<NoteResponse>(operationPath('createNote', {}), body)

  return reveal(response.data)
}

export interface UpdateNoteInput {
  readonly id: string
  readonly request: NoteRequest
}

export async function updateNote(input: UpdateNoteInput): Promise<NoteResponse> {
  const response = await serverClient.put<NoteResponse>(
    operationPath('updateNote', { id: input.id }),
    await seal(input.request, isEncryptedNote(input.id)),
  )

  return reveal(response.data)
}

export interface NoteFlagInput {
  readonly id: string
  readonly flag: NoteFlag
  readonly value: boolean
}

export async function patchNoteFlags(input: NoteFlagInput): Promise<NoteResponse> {
  const body: NotePinnedFlagsRequest | NoteArchivedFlagsRequest =
    input.flag === NoteFlag.PINNED ? { pinned: input.value } : { archived: input.value }
  const response = await serverClient.patch<NoteResponse>(
    operationPath('patchNoteFlags', { id: input.id }),
    body,
  )

  return reveal(response.data)
}

export interface AppendNoteInput {
  readonly id: string
  readonly content: string
  readonly requestId: string
}

export async function appendNote(input: AppendNoteInput): Promise<NoteAppendResponse> {
  const body: NoteAppendRequest = { content: input.content, requestId: input.requestId }
  const response = await serverClient.post<NoteAppendResponse>(
    operationPath('appendNote', { id: input.id }),
    body,
  )

  return response.data
}

export async function deleteNote(id: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deleteNote', { id }))
}

function listPageFrom(value: unknown): PageResponseNoteListResponse | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined
  }

  return value as PageResponseNoteListResponse
}

async function fetchNoteListPage(page: number): Promise<PageResponseNoteListResponse> {
  const response = await serverClient.get<PageResponseNoteListResponse | null>(NOTE_LISTS_PATH, {
    params: { page, size: NOTE_LIST_PAGE_SIZE },
  })

  return (
    listPageFrom(response.data) ?? {
      items: [],
      page,
      size: NOTE_LIST_PAGE_SIZE,
      totalElements: 0,
      totalPages: 0,
    }
  )
}

export async function listNoteLists(): Promise<NoteListResponse[]> {
  const first = await fetchNoteListPage(0)
  const lists = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await fetchNoteListPage(page)

    lists.push(...next.items)
  }

  rememberLists(lists)

  return lists
}

async function fetchTagPage(page: number): Promise<PageResponseTagResponse | undefined> {
  const response = await serverClient.get<PageResponseTagResponse | null>(TAGS_PATH, {
    params: { page, size: NOTE_LIST_PAGE_SIZE },
  })
  const data = response.data

  if (data === null || !Array.isArray(data.items)) {
    return undefined
  }

  return data
}

/** Tag names for note rows and the filter, without reaching into the tags feature. */
export async function listNoteTags(): Promise<TagResponse[]> {
  const first = await fetchTagPage(0)

  if (first === undefined) {
    return []
  }

  const tags = [...first.items]

  for (let page = 1; page < first.totalPages; page += 1) {
    const next = await fetchTagPage(page)

    if (next !== undefined) {
      tags.push(...next.items)
    }
  }

  return tags
}
