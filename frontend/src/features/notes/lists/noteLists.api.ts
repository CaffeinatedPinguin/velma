import { operationPath, serverClient } from '../../../shared/api'
import type {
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

export async function createNoteList(request: NoteListRequest): Promise<CreateNoteListResponse> {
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

export async function moveNoteToList(input: MoveNoteInput): Promise<NoteResponse> {
  const request: NoteListAssignmentRequest = { listId: input.listId }
  const response = await serverClient.put<MoveNoteToListResponse>(
    operationPath('moveNoteToList', { id: input.id }),
    request,
  )

  return response.data
}
