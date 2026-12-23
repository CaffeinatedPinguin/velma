import type { NoteListResponse, NoteResponse, TagResponse } from '../shared/api/generated/types'
import { apiKey } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { NOTE_LISTS_PATH, NOTES_PATH } from './notesApi'
import { person } from './personSession'
import { ME_PATH, TAGS, TAGS_PATH, tagPage } from './tagsApi'

export const SEARCH_PATH = ['', 'api', 'v1', 'search'].join('/')

const LISTS: readonly NoteListResponse[] = [
  { id: '11111111-1111-4111-8111-111111111111', name: 'Praca', position: 1, encrypted: false },
  { id: '22222222-2222-4222-8222-222222222222', name: 'Dom', position: 2, encrypted: false },
]

export interface SearchApiOptions {
  readonly notes?: readonly NoteResponse[]
  readonly tags?: readonly TagResponse[]
  readonly catalog?: readonly TagResponse[]
  readonly search?: (request: ApiRequest) => ApiReply | undefined
}

interface SearchQueryParams {
  readonly q: string
  readonly noteInbox?: boolean
  readonly noteListId?: string
}

function paramsOf(request: ApiRequest): SearchQueryParams {
  const raw = (request.params ?? {}) as Record<string, unknown>

  return {
    q: typeof raw.q === 'string' ? raw.q : '',
    ...(raw.noteInbox === true ? { noteInbox: true } : {}),
    ...(typeof raw.noteListId === 'string' ? { noteListId: raw.noteListId } : {}),
  }
}

function matchesScope(note: NoteResponse, params: SearchQueryParams): boolean {
  if (params.noteInbox === true) {
    return note.listId === null || note.listId === undefined
  }

  if (params.noteListId !== undefined) {
    return note.listId === params.noteListId
  }

  return true
}

function tokenList(q: string): string[] {
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token !== '')
}

function tagNamesOf(tokens: readonly string[]): string[] {
  return tokens.filter((token) => token.startsWith('#')).map((token) => token.slice(1))
}

function noteMatches(note: NoteResponse, q: string, tags: readonly TagResponse[]): boolean {
  const tokens = tokenList(q)

  if (tokens.length === 0) {
    return false
  }

  const text = tokens.filter((token) => !token.startsWith('#')).join(' ')
  const tagNames = tagNamesOf(tokens)
  const haystack = `${note.title ?? ''} ${note.content}`.toLowerCase()

  if (text !== '' && !haystack.includes(text)) {
    return false
  }

  return tagNames.every((name) => {
    const tag = tags.find((item) => item.name.trim().toLowerCase() === name)

    return tag !== undefined && note.tagIds.includes(tag.id)
  })
}

function tagNeedles(tagNames: readonly string[], text: string): string[] {
  if (tagNames.length > 0) {
    return [...tagNames]
  }

  if (text === '') {
    return []
  }

  return [text]
}

function matchesTag(tag: TagResponse, needles: readonly string[]): boolean {
  const name = tag.name.trim().toLowerCase()

  return needles.some((needle) => name.includes(needle))
}

function tagsMatching(tags: readonly TagResponse[], q: string): TagResponse[] {
  const tokens = tokenList(q)

  if (tokens.length === 0) {
    return []
  }

  const text = tokens.filter((token) => !token.startsWith('#')).join(' ')
  const needles = tagNeedles(tagNamesOf(tokens), text)

  return tags.filter((tag) => matchesTag(tag, needles))
}

function noteDetailId(url: string): string | null {
  const prefix = `${NOTES_PATH}/`

  if (!url.startsWith(prefix)) {
    return null
  }

  const [id = ''] = url.slice(prefix.length).split('/')

  return id
}

function noteNotFound(): ApiReply {
  const error = { status: 404, code: 'note_not_found', detail: '', params: {}, errors: [] }

  return { status: 404, data: error }
}

function searchReply(
  notes: readonly NoteResponse[],
  options: SearchApiOptions,
  request: ApiRequest,
): ApiReply {
  const custom = options.search?.(request)

  if (custom !== undefined) {
    return custom
  }

  const params = paramsOf(request)
  const tags = options.tags ?? []
  const matched: NoteResponse[] = []

  for (const note of notes) {
    if (matchesScope(note, params) && noteMatches(note, params.q, tags)) {
      matched.push({ ...note })
    }
  }

  return { status: 200, data: { notes: matched, tags: tagsMatching(tags, params.q) } }
}

function listPageReply(): ApiReply {
  const data = {
    items: [...LISTS],
    page: 0,
    size: 100,
    totalElements: LISTS.length,
    totalPages: 1,
  }

  return { status: 200, data }
}

function detailReply(notes: readonly NoteResponse[], request: ApiRequest): ApiReply | null {
  const id = noteDetailId(request.url)

  if (request.method !== 'GET' || id === null) {
    return null
  }

  const found = notes.find((note) => note.id === id)

  if (found === undefined) {
    return noteNotFound()
  }

  return { status: 200, data: found }
}

export function searchResponder(options: SearchApiOptions = {}): ApiResponder {
  const notes = options.notes ?? []
  const catalog = options.catalog ?? TAGS

  return (request) => {
    const key = apiKey(request.method, request.url)

    if (key === apiKey('GET', SEARCH_PATH)) {
      return searchReply(notes, options, request)
    }

    if (key === apiKey('GET', ME_PATH)) {
      return { status: 200, data: person() }
    }

    if (key === apiKey('GET', TAGS_PATH)) {
      return { status: 200, data: tagPage(catalog) }
    }

    if (key === apiKey('GET', NOTE_LISTS_PATH)) {
      return listPageReply()
    }

    return detailReply(notes, request) ?? { status: 204 }
  }
}
