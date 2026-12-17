import type { NoteAttachmentResponse } from '../shared/api/generated/types'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { NOTES_PATH } from './notesApi'

export const FILES_PATH = ['', 'api', 'v1', 'files'].join('/')

export const ATTACHMENT_1: NoteAttachmentResponse = {
  fileId: '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  name: 'paragon-zakupy.pdf',
  contentType: 'application/pdf',
  sizeBytes: 180 * 1024,
  createdAt: '2026-12-15T10:00:00Z',
}

export const ATTACHMENT_2: NoteAttachmentResponse = {
  fileId: '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  name: 'umowa.png',
  contentType: 'image/png',
  sizeBytes: 2048,
  createdAt: '2026-12-16T10:00:00Z',
}

export const UPLOADED_ATTACHMENT: NoteAttachmentResponse = {
  fileId: '33333333-cccc-4ccc-8ccc-cccccccccccc',
  name: 'notatka.txt',
  contentType: 'text/plain',
  sizeBytes: 12,
  createdAt: '2026-12-17T10:00:00Z',
}

export interface AttachmentApiState {
  readonly byNote: Map<string, NoteAttachmentResponse[]>
}

export interface AttachmentApi {
  readonly state: AttachmentApiState
  readonly respond: ApiResponder
}

function attachmentsOf(state: AttachmentApiState, noteId: string): NoteAttachmentResponse[] {
  return state.byNote.get(noteId) ?? []
}

function parseAttachments(request: ApiRequest): { noteId: string; fileId: string } | null {
  if (!request.url.startsWith(`${NOTES_PATH}/`)) {
    return null
  }
  const rest = request.url.slice(NOTES_PATH.length + 1)
  const [noteId = '', section = '', fileId = ''] = rest.split('/')
  if (section !== 'attachments') {
    return null
  }
  return { noteId, fileId }
}

function parseFile(data: unknown): File | null {
  if (typeof FormData === 'undefined' || !(data instanceof FormData)) {
    return null
  }
  const file = data.get('file')
  return file instanceof File ? file : null
}

function createdAttachment(file: File | null): NoteAttachmentResponse {
  if (file === null) {
    return UPLOADED_ATTACHMENT
  }
  return {
    ...UPLOADED_ATTACHMENT,
    name: file.name,
    contentType: file.type === '' ? 'application/octet-stream' : file.type,
    sizeBytes: file.size,
  }
}

function handleAttachment(request: ApiRequest, state: AttachmentApiState): ApiReply | null {
  const target = parseAttachments(request)
  if (target === null) {
    return null
  }
  const current = attachmentsOf(state, target.noteId)
  if (request.method === 'GET' && target.fileId === '') {
    return { status: 200, data: current }
  }
  if (request.method === 'POST' && target.fileId === '') {
    const created = createdAttachment(parseFile(request.data))
    state.byNote.set(target.noteId, [...current, created])
    return { status: 201, data: created }
  }
  if (request.method === 'DELETE' && target.fileId !== '') {
    state.byNote.set(
      target.noteId,
      current.filter((item) => item.fileId !== target.fileId),
    )
    return { status: 204 }
  }
  return null
}

export function createAttachmentApi(
  base: ApiResponder,
  initial: Readonly<Record<string, readonly NoteAttachmentResponse[]>> = {},
): AttachmentApi {
  const state: AttachmentApiState = {
    byNote: new Map(Object.entries(initial).map(([noteId, items]) => [noteId, [...items]])),
  }
  const respond: ApiResponder = (request) => {
    if (request.method === 'GET' && request.url.startsWith(`${FILES_PATH}/`)) {
      return { status: 200, data: 'file-body', headers: { 'content-type': 'application/pdf' } }
    }
    return handleAttachment(request, state) ?? base(request)
  }
  return { state, respond }
}
