import type {
  NoteListResponse,
  NoteRequest,
  NoteResponse,
} from '../../../shared/api/generated/types'
import { currentSession, openWithSession, sealWithSession, subscribeSession } from '../../vault'

// The one place where notes are sealed and opened, so the screens only ever see
// readable notes. It remembers which lists and notes of this session are
// encrypted, to seal the writes that carry only an id.

const encryptedLists = new Set<string>()
const encryptedNotes = new Set<string>()

subscribeSession(() => {
  if (currentSession() === null) {
    encryptedLists.clear()
    encryptedNotes.clear()
  }
})

export function rememberLists(lists: readonly NoteListResponse[]): void {
  for (const list of lists) {
    if (list.encrypted) {
      encryptedLists.add(list.id)
    }
  }
}

export function isEncryptedList(listId: string | null | undefined): boolean {
  return listId !== null && listId !== undefined && encryptedLists.has(listId)
}

export function isEncryptedNote(id: string): boolean {
  return encryptedNotes.has(id)
}

/** Fills the title and content of an encrypted note; `cipherText` stays as its mark. */
export async function reveal(note: NoteResponse): Promise<NoteResponse> {
  if (typeof note.cipherText !== 'string') {
    encryptedNotes.delete(note.id)

    return note
  }

  encryptedNotes.add(note.id)
  const text = await openWithSession(note.cipherText)

  return { ...note, title: text.title, content: text.content }
}

export function revealAll(notes: readonly NoteResponse[]): Promise<NoteResponse[]> {
  return Promise.all(notes.map(reveal))
}

/** The request of an encrypted note carries its text only as cipher text. */
export async function seal(request: NoteRequest, encrypted: boolean): Promise<NoteRequest> {
  if (!encrypted) {
    return request
  }

  const { title, content, ...rest } = request
  const cipherText = await sealWithSession({ title: title ?? null, content: content ?? '' })

  return { ...rest, cipherText }
}
