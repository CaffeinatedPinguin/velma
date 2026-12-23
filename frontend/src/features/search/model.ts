import type { SearchResponse, TagResponse } from '../../shared/api/generated/types'
import {
  ALL_NOTES_SCOPE,
  INBOX_NOTES_SCOPE,
  isNoteListId,
  noteListPath,
  notesScopeKey,
  NoteRoutePath,
  NoteScopeKind,
} from '../notes'
import type { NoteScope } from '../notes'
import { isTaskListId } from '../tasks'
import { RoutePath, taskListPath } from '../../shared/routing/paths'

export const SEARCH_ROUTE_PATH = '/search'
export const SEARCH_QUERY_MAX_LENGTH = 200
export const SEARCH_TAG_SUGGESTION_LIMIT = 8
export const SEARCH_DEBOUNCE_MS = 300
export const SEARCH_SNIPPET_MAX_LENGTH = 160

export const TaskSearchKind = {
  ALL: 'tasks',
  LIST: 'task-list',
} as const

export type TaskSearchScope =
  | { readonly kind: typeof TaskSearchKind.ALL }
  | { readonly kind: typeof TaskSearchKind.LIST; readonly listId: string }

/** A search belongs to one module: the notes with their scopes or the tasks with theirs. */
export type SearchScope = NoteScope | TaskSearchScope

export const ALL_TASKS_SCOPE: TaskSearchScope = { kind: TaskSearchKind.ALL }

/** The address value that names the tasks module; without it a search is about notes. */
export const TASKS_MODULE = 'tasks'

export function isTaskScope(scope: SearchScope): scope is TaskSearchScope {
  return scope.kind === TaskSearchKind.ALL || scope.kind === TaskSearchKind.LIST
}

export interface SearchPageSearch {
  readonly q?: string
  readonly listId?: string
  readonly inbox?: '1'
  readonly module?: typeof TASKS_MODULE
  readonly taskListId?: string
}

/** The address values before any check; the router and the shell read them differently. */
interface RawPageSearch {
  readonly q?: string | undefined
  readonly listId?: string | undefined
  readonly inbox?: unknown
  readonly module?: unknown
  readonly taskListId?: string | undefined
}

const INBOX_FLAGS: readonly unknown[] = ['1', 1, true, 'true']

function addressScope(raw: RawPageSearch): Omit<SearchPageSearch, 'q'> {
  if (raw.taskListId !== undefined && isTaskListId(raw.taskListId)) {
    return { taskListId: raw.taskListId }
  }

  if (raw.module === TASKS_MODULE) {
    return { module: TASKS_MODULE }
  }

  if (raw.listId !== undefined && isNoteListId(raw.listId)) {
    return { listId: raw.listId }
  }

  return INBOX_FLAGS.includes(raw.inbox) ? { inbox: '1' } : {}
}

/**
 * The one reading of a search address: a query and a single scope. A list wins
 * over the inbox, so the API never receives both, and malformed values are dropped.
 */
export function pageSearchOf(raw: RawPageSearch): SearchPageSearch {
  const q = raw.q !== undefined && raw.q.trim() !== '' ? { q: raw.q } : {}

  return { ...q, ...addressScope(raw) }
}

export function parseSearchString(searchStr: string): SearchPageSearch {
  return pageSearchOf(Object.fromEntries(new URLSearchParams(searchStr)))
}

export function scopeFromPageSearch(search: SearchPageSearch): SearchScope {
  if (search.taskListId !== undefined) {
    return { kind: TaskSearchKind.LIST, listId: search.taskListId }
  }

  if (search.module === TASKS_MODULE) {
    return ALL_TASKS_SCOPE
  }

  if (search.listId !== undefined) {
    return { kind: NoteScopeKind.LIST, listId: search.listId }
  }

  if (search.inbox === '1') {
    return INBOX_NOTES_SCOPE
  }

  return ALL_NOTES_SCOPE
}

export function pageSearchFor(query: string, scope: SearchScope): SearchPageSearch {
  const q = query.trim() === '' ? {} : { q: query }

  if (scope.kind === TaskSearchKind.LIST) {
    return { ...q, taskListId: scope.listId }
  }

  if (scope.kind === TaskSearchKind.ALL) {
    return { ...q, module: TASKS_MODULE }
  }

  if (scope.kind === NoteScopeKind.LIST) {
    return { ...q, listId: scope.listId }
  }

  if (scope.kind === NoteScopeKind.INBOX) {
    return { ...q, inbox: '1' as const }
  }

  return q
}

export function searchScopeKey(scope: SearchScope): string {
  if (scope.kind === TaskSearchKind.LIST) {
    return `${TaskSearchKind.LIST}:${scope.listId}`
  }

  return scope.kind === TaskSearchKind.ALL ? TaskSearchKind.ALL : notesScopeKey(scope)
}

export function sameSearchScope(left: SearchScope, right: SearchScope): boolean {
  return searchScopeKey(left) === searchScopeKey(right)
}

function taskScopeFromPath(pathname: string): SearchScope {
  const prefix = `${RoutePath.LISTS}/`
  const [listId = ''] = pathname.startsWith(prefix) ? pathname.slice(prefix.length).split('/') : []

  return isTaskListId(listId) ? { kind: TaskSearchKind.LIST, listId } : ALL_TASKS_SCOPE
}

/** The module on screen decides the scope; tasks own every path outside the notes. */
export function searchScopeFromPath(pathname: string): SearchScope {
  if (pathname !== NoteRoutePath.NOTES && !pathname.startsWith(`${NoteRoutePath.NOTES}/`)) {
    return taskScopeFromPath(pathname)
  }

  if (pathname === NoteRoutePath.INBOX || pathname.startsWith(`${NoteRoutePath.INBOX}/`)) {
    return INBOX_NOTES_SCOPE
  }

  const listPrefix = `${NoteRoutePath.NOTES}/`

  if (!pathname.startsWith(listPrefix)) {
    return ALL_NOTES_SCOPE
  }

  const [segment = ''] = pathname.slice(listPrefix.length).split('/')

  if (isNoteListId(segment)) {
    return { kind: NoteScopeKind.LIST, listId: segment }
  }

  return ALL_NOTES_SCOPE
}

/** Where closing the phone search returns to. */
export function pathForScope(scope: SearchScope): string {
  if (scope.kind === TaskSearchKind.LIST) {
    return taskListPath(scope.listId)
  }

  if (scope.kind === TaskSearchKind.ALL) {
    return RoutePath.TODAY
  }

  if (scope.kind === NoteScopeKind.LIST) {
    return noteListPath(scope.listId)
  }

  if (scope.kind === NoteScopeKind.INBOX) {
    return NoteRoutePath.INBOX
  }

  return NoteRoutePath.NOTES
}

export function isEmptySearchQuery(query: string): boolean {
  return query.trim() === ''
}

export function isSearchQueryTooLong(query: string): boolean {
  return Array.from(query).length > SEARCH_QUERY_MAX_LENGTH
}

export interface ActiveTagToken {
  readonly start: number
  readonly prefix: string
}

export function activeTagToken(query: string): ActiveTagToken | null {
  const match = /(?:^|\s)#([^\s#]*)$/.exec(query)

  if (match === null) {
    return null
  }

  const prefix = match[1] ?? ''

  return { start: query.length - prefix.length - 1, prefix }
}

export function replaceTagToken(query: string, token: ActiveTagToken, name: string): string {
  return `${query.slice(0, token.start)}#${name}`
}

export function filterTagSuggestions(tags: readonly TagResponse[], prefix: string): TagResponse[] {
  const needle = prefix.trim().toLowerCase()

  return tags
    .filter((tag) => {
      const name = tag.name.trim()

      return !/\s/.test(name) && (needle === '' || name.toLowerCase().startsWith(needle))
    })
    .slice(0, SEARCH_TAG_SUGGESTION_LIMIT)
}

export function searchSnippet(content: string): string {
  const normalized = content.replace(/\s+/g, ' ').trim()
  const characters = Array.from(normalized)

  if (characters.length <= SEARCH_SNIPPET_MAX_LENGTH) {
    return normalized
  }

  return `${characters.slice(0, SEARCH_SNIPPET_MAX_LENGTH).join('')}…`
}

/**
 * The sections a scope shows. The API answers for every module at once, so the
 * other module is dropped here; one task list shows only its own tasks.
 */
export function visibleResults(data: Partial<SearchResponse>, scope: SearchScope): SearchResponse {
  const { notes = [], tags = [], taskLists = [], tasks = [] } = data

  if (scope.kind === TaskSearchKind.LIST) {
    return { notes: [], tags: [], taskLists: [], tasks }
  }

  if (scope.kind === TaskSearchKind.ALL) {
    return { notes: [], tags, taskLists, tasks }
  }

  return { notes, tags, taskLists: [], tasks: [] }
}
