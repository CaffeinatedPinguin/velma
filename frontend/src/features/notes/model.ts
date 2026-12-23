import {
  NOTE_APPEND_REQUEST_CONTENT_MAX_LENGTH,
  NOTE_REQUEST_CONTENT_MAX_LENGTH,
  NOTE_REQUEST_TAG_IDS_MAX_ITEMS,
  NOTE_REQUEST_TITLE_MAX_LENGTH,
} from '../../shared/api/generated/limits'
import type { NoteResponse } from '../../shared/api/generated/types'

/** The API page size cap; the catalog and note pickers load every page. */
export const NOTE_PAGE_SIZE = 50
export const NOTE_LIST_PAGE_SIZE = 100

const SECONDS_PER_MINUTE = 60
const MINUTES_PER_HOUR = 60
const HOURS_PER_DAY = 24
const MILLISECONDS_PER_SECOND = 1000

export const RECENT_WINDOW_DAYS = 7
const RECENT_WINDOW_MS =
  RECENT_WINDOW_DAYS *
  HOURS_PER_DAY *
  MINUTES_PER_HOUR *
  SECONDS_PER_MINUTE *
  MILLISECONDS_PER_SECOND

export const NoteScopeKind = {
  ALL: 'all',
  INBOX: 'inbox',
  LIST: 'list',
} as const

export type NoteScopeKind = (typeof NoteScopeKind)[keyof typeof NoteScopeKind]

export type NoteScope =
  | { readonly kind: typeof NoteScopeKind.ALL }
  | { readonly kind: typeof NoteScopeKind.INBOX }
  | { readonly kind: typeof NoteScopeKind.LIST; readonly listId: string }

export const NoteFilter = {
  ALL: 'all',
  PINNED: 'pinned',
  RECENT: 'recent',
} as const

export type NoteFilter = (typeof NoteFilter)[keyof typeof NoteFilter]

export const NoteSort = {
  UPDATED: 'updatedAt,desc',
  CREATED: 'createdAt,asc',
  TITLE: 'title,asc',
} as const

export type NoteSort = (typeof NoteSort)[keyof typeof NoteSort]

export const NoteFlag = {
  PINNED: 'pinned',
  ARCHIVED: 'archived',
} as const

export type NoteFlag = (typeof NoteFlag)[keyof typeof NoteFlag]

export const NotesArchiveView = {
  ACTIVE: 'active',
  ARCHIVED: 'archived',
} as const

export type NotesArchiveView = (typeof NotesArchiveView)[keyof typeof NotesArchiveView]

export interface NoteListFilters {
  readonly archived: boolean
  readonly filter: NoteFilter
  readonly sort: NoteSort
}

export interface NoteDraftValues {
  readonly title: string
  readonly content: string
  readonly tagIds: readonly string[]
}

export interface NoteDraftErrors {
  readonly title: string | null
  readonly content: string | null
  readonly tags: string | null
}

export const NoteRoutePath = {
  NOTES: '/notes',
  INBOX: '/notes/inbox',
  LISTS: '/notes/lists',
  LIST: '/notes/$listId',
} as const

export const ALL_NOTES_SCOPE: NoteScope = { kind: NoteScopeKind.ALL }
export const INBOX_NOTES_SCOPE: NoteScope = { kind: NoteScopeKind.INBOX }
export const ACTIVE_ALL_FILTERS: NoteListFilters = {
  archived: false,
  filter: NoteFilter.ALL,
  sort: NoteSort.UPDATED,
}

export function notesScopeKey(scope: NoteScope): string {
  return scope.kind === NoteScopeKind.LIST ? `list:${scope.listId}` : scope.kind
}

export function noteListPath(listId: string): string {
  return `${NoteRoutePath.NOTES}/${encodeURIComponent(listId)}`
}

/** The management catalog ordered by the server's dense 1-based positions. */
/** An encrypted note has no attachments and takes no appends. */
export function isEncrypted(note: { readonly cipherText?: string | null | undefined }): boolean {
  return typeof note.cipherText === 'string'
}

/** Encrypted lists come after the others; each kind has its own positions. */
export function sortNoteLists<
  T extends { readonly position: number; readonly encrypted?: boolean },
>(lists: readonly T[]): T[] {
  return [...lists].sort(
    (left, right) =>
      Number(left.encrypted === true) - Number(right.encrypted === true) ||
      left.position - right.position,
  )
}

export function recentCutoff(now = Date.now()): string {
  return new Date(now - RECENT_WINDOW_MS).toISOString()
}

/** The server counts code points, so validation does too. */
export function codePointLength(value: string): number {
  return Array.from(value).length
}

/** Converts the append offset from Unicode code points to a JS UTF-16 index. */
export function utf16Offset(value: string, codePointOffset: number): number {
  return Array.from(value).slice(0, codePointOffset).join('').length
}

export function normalizeNoteTitle(title: string): string | null {
  return title.trim() === '' ? null : title
}

export function noteFallbackTitle(note: NoteResponse): string {
  const firstLine = note.content.split('\n')[0]?.trim() ?? ''

  return firstLine === '' ? note.content.trim() : firstLine
}

export function noteTitleText(note: NoteResponse, untitled: string): string {
  const title = note.title?.trim() ?? ''

  return title === '' ? noteFallbackTitle(note) || untitled : title
}

export function notePreview(note: NoteResponse): string {
  return note.content.replace(/\s+/g, ' ').trim()
}

export function draftFromNote(note: NoteResponse): NoteDraftValues {
  return {
    title: note.title ?? '',
    content: note.content,
    tagIds: [...note.tagIds],
  }
}

export const EMPTY_NOTE_DRAFT: NoteDraftValues = { title: '', content: '', tagIds: [] }

export function validateNoteDraft(values: NoteDraftValues): NoteDraftErrors {
  const titleLength = codePointLength(values.title)
  const contentLength = codePointLength(values.content)
  const title = titleLength > NOTE_REQUEST_TITLE_MAX_LENGTH ? 'title_too_long' : null
  let content: string | null = null

  if (values.content.trim() === '') {
    content = 'content_required'
  } else if (contentLength > NOTE_REQUEST_CONTENT_MAX_LENGTH) {
    content = 'content_too_long'
  }

  const tags = values.tagIds.length > NOTE_REQUEST_TAG_IDS_MAX_ITEMS ? 'tags_too_many' : null

  return { title, content, tags }
}

const APPEND_SEPARATOR_LENGTH = 2

export function appendTooLong(note: NoteResponse, fragment: string): boolean {
  const length = codePointLength(note.content) + APPEND_SEPARATOR_LENGTH + codePointLength(fragment)

  return length > NOTE_APPEND_REQUEST_CONTENT_MAX_LENGTH
}

export function isDraftDirty(values: NoteDraftValues, initial: NoteDraftValues): boolean {
  if (values.title !== initial.title || values.content !== initial.content) {
    return true
  }

  return (
    values.tagIds.length !== initial.tagIds.length ||
    values.tagIds.some((id, index) => id !== initial.tagIds[index])
  )
}

export function compareNotes(left: NoteResponse, right: NoteResponse, sort: NoteSort): number {
  if (left.pinned !== right.pinned) {
    return left.pinned ? -1 : 1
  }

  if (sort === NoteSort.TITLE) {
    return noteFallbackTitle(left).localeCompare(noteFallbackTitle(right))
  }

  if (sort === NoteSort.CREATED) {
    return left.createdAt.localeCompare(right.createdAt)
  }

  return right.updatedAt.localeCompare(left.updatedAt)
}

export function filterNote(
  note: NoteResponse,
  scope: NoteScope,
  filters: NoteListFilters,
  cutoff: string,
): boolean {
  if (note.archived !== filters.archived) {
    return false
  }

  if (!matchesScope(note, scope)) {
    return false
  }

  if (filters.filter === NoteFilter.PINNED && !note.pinned) {
    return false
  }

  if (filters.filter === NoteFilter.RECENT && note.updatedAt < cutoff) {
    return false
  }

  return true
}

function matchesScope(note: NoteResponse, scope: NoteScope): boolean {
  if (scope.kind === NoteScopeKind.ALL) {
    return true
  }

  if (scope.kind === NoteScopeKind.INBOX) {
    return note.listId === null || note.listId === undefined
  }

  return note.listId === scope.listId
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isNoteListId(value: string): boolean {
  return UUID.test(value)
}

export function isNoteId(value: string): boolean {
  return UUID.test(value)
}

const UUID_BYTE_COUNT = 16
const UUID_VERSION_OFFSET = 6
const UUID_VARIANT_OFFSET = 8
const UUID_VERSION_MASK = 0x0f
const UUID_VERSION_4 = 0x40
const UUID_VARIANT_MASK = 0x3f
const UUID_VARIANT_RFC4122 = 0x80
const UUID_HEX_RADIX = 16
const UUID_HEX_PAD = 2
const UUID_GROUP_1 = 8
const UUID_GROUP_2 = 12
const UUID_GROUP_3 = 16
const UUID_GROUP_4 = 20
const UUID_RANDOM_LIMIT = 0x100

function randomBytes(): Uint8Array {
  const bytes = new Uint8Array(UUID_BYTE_COUNT)

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)

    return bytes
  }

  for (let index = 0; index < UUID_BYTE_COUNT; index += 1) {
    bytes[index] = Math.floor(Math.random() * UUID_RANDOM_LIMIT)
  }

  return bytes
}

function byteToHex(byte: number): string {
  return byte.toString(UUID_HEX_RADIX).padStart(UUID_HEX_PAD, '0')
}

export function newAppendRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  const bytes = randomBytes()
  const versionByte = bytes[UUID_VERSION_OFFSET] ?? 0
  const variantByte = bytes[UUID_VARIANT_OFFSET] ?? 0

  bytes[UUID_VERSION_OFFSET] = (versionByte & UUID_VERSION_MASK) | UUID_VERSION_4
  bytes[UUID_VARIANT_OFFSET] = (variantByte & UUID_VARIANT_MASK) | UUID_VARIANT_RFC4122
  const hex = Array.from(bytes, byteToHex).join('')

  return [
    hex.slice(0, UUID_GROUP_1),
    hex.slice(UUID_GROUP_1, UUID_GROUP_2),
    hex.slice(UUID_GROUP_2, UUID_GROUP_3),
    hex.slice(UUID_GROUP_3, UUID_GROUP_4),
    hex.slice(UUID_GROUP_4),
  ].join('-')
}
