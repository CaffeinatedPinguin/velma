import type { TagResponse } from '../../shared/api/generated/types'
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

export const SEARCH_ROUTE_PATH = '/search'
export const SEARCH_QUERY_MAX_LENGTH = 200
export const SEARCH_TAG_SUGGESTION_LIMIT = 8
export const SEARCH_DEBOUNCE_MS = 300
export const SEARCH_SNIPPET_MAX_LENGTH = 160

export type SearchScope = NoteScope

export interface SearchPageSearch {
  readonly q?: string
  readonly listId?: string
  readonly inbox?: '1'
}

function inboxFlag(value: string | null): boolean {
  return value === '1' || value === 'true'
}

export function parseSearchString(searchStr: string): SearchPageSearch {
  const params = new URLSearchParams(searchStr)
  const q = params.get('q')
  const listIdRaw = params.get('listId')
  const listId = listIdRaw !== null && isNoteListId(listIdRaw) ? listIdRaw : undefined
  const inbox = inboxFlag(params.get('inbox'))
  return {
    ...(q !== null && q.trim() !== '' ? { q } : {}),
    ...(listId === undefined ? {} : { listId }),
    ...(listId === undefined && inbox ? { inbox: '1' as const } : {}),
  }
}

export function scopeFromPageSearch(search: SearchPageSearch): SearchScope {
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
  if (scope.kind === NoteScopeKind.LIST) {
    return { ...q, listId: scope.listId }
  }
  if (scope.kind === NoteScopeKind.INBOX) {
    return { ...q, inbox: '1' as const }
  }
  return q
}

export function searchScopeKey(scope: SearchScope): string {
  return notesScopeKey(scope)
}

export function sameSearchScope(left: SearchScope, right: SearchScope): boolean {
  if (left.kind === NoteScopeKind.LIST && right.kind === NoteScopeKind.LIST) {
    return left.listId === right.listId
  }
  return left.kind === right.kind
}

export function searchScopeFromPath(pathname: string): SearchScope {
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

export function notesPathForScope(scope: SearchScope): string {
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
