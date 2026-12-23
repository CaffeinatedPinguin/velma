import { operationPath, serverClient } from '../../../shared/api'
import { getNote, learnList } from '../api/notes.api'
import { isEncryptedList, isEncryptedNote, reveal, seal } from '../api/sealing'
import type {
  CreateNoteListRequest,
  CreateNoteListResponse,
  GetNoteListResponse,
  MoveNoteListResponse,
  MoveNoteToListResponse,
  NoteListAssignmentRequest,
  NoteListPositionRequest,
  NoteListRequest,
  NoteResponse,
  UpdateNoteListResponse,
} from '../../../shared/api/generated/types'

export interface UpdateNoteListInput {
  readonly id: string
  readonly request: NoteListRequest
}

export interface MoveNoteListInput {
  readonly id: string
  readonly targetPosition: number
}

export interface MoveNoteInput {
  readonly id: string
  readonly listId: string | null
}

export async function getNoteList(id: string): Promise<GetNoteListResponse> {
  const response = await serverClient.get<GetNoteListResponse>(operationPath('getNoteList', { id }))

  return response.data
}

export async function createNoteList(
  request: CreateNoteListRequest,
): Promise<CreateNoteListResponse> {
  const response = await serverClient.post<CreateNoteListResponse>(
    operationPath('createNoteList', {}),
    request,
  )

  return response.data
}

export async function updateNoteList(input: UpdateNoteListInput): Promise<UpdateNoteListResponse> {
  const response = await serverClient.put<UpdateNoteListResponse>(
    operationPath('updateNoteList', { id: input.id }),
    input.request,
  )

  return response.data
}

export async function deleteNoteList(id: string): Promise<void> {
  await serverClient.delete<unknown>(operationPath('deleteNoteList', { id }))
}

export async function moveNoteList(input: MoveNoteListInput): Promise<MoveNoteListResponse> {
  const request: NoteListPositionRequest = { targetPosition: input.targetPosition }
  const response = await serverClient.put<MoveNoteListResponse>(
    operationPath('moveNoteList', { id: input.id }),
    request,
  )

  return response.data
}

/** A move across the encryption boundary sends the text in its new form. */
async function assignmentOf(input: MoveNoteInput): Promise<NoteListAssignmentRequest> {
  const { id, listId } = input

  await learnList(listId)
  const encrypted = isEncryptedList(listId)

  if (encrypted === isEncryptedNote(id)) {
    return { listId }
  }

  const note = await getNote(id)
  const text = { title: note.title ?? null, content: note.content }

  if (!encrypted) {
    return { listId, ...text }
  }

  const sealed = await seal({ content: text.content, title: text.title }, true)

  return { listId, cipherText: sealed.cipherText ?? null }
}

export async function moveNoteToList(input: MoveNoteInput): Promise<NoteResponse> {
  const request = await assignmentOf(input)
  const response = await serverClient.put<MoveNoteToListResponse>(
    operationPath('moveNoteToList', { id: input.id }),
    request,
  )

  return reveal(response.data)
}
