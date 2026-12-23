import type { NoteListResponse, NoteResponse } from '../shared/api/generated/types'
import type { ApiRequest, ApiResponder } from './apiAdapter'
import { createNotesResponder, ME_PATH, NOTE_LISTS_PATH, NOTES_PATH } from './notesMock'
import type { NotesState } from './notesMock'
import { TAG_HOME } from './tagsApi'

export { ME_PATH, NOTE_LISTS_PATH, NOTES_PATH }
export type { NotesState }

export const NOTE_LIST_WORK_ID = '11111111-1111-4111-8111-111111111111'
export const NOTE_LIST_HOME_ID = '22222222-2222-4222-8222-222222222222'
export const NOTE_1_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
export const NOTE_2_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
export const NOTE_ARCHIVED_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'

export const LISTS: readonly NoteListResponse[] = [
  { id: NOTE_LIST_WORK_ID, name: 'Praca', position: 1, encrypted: false },
  { id: NOTE_LIST_HOME_ID, name: 'Dom', position: 2, encrypted: false },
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

export interface NotesApi {
  readonly state: NotesState
  readonly respond: ApiResponder
}

export function createNotesApi(initial: readonly NoteResponse[] = INITIAL_NOTES): NotesApi {
  const state: NotesState = { notes: [...initial], lists: LISTS.map((list) => ({ ...list })) }

  return { state, respond: createNotesResponder(state) }
}

export function jsonBody(request: ApiRequest | undefined): Record<string, unknown> {
  if (request === undefined) {
    throw new Error('Missing request')
  }

  return JSON.parse(String(request.data)) as Record<string, unknown>
}
