import type { AttachmentItem } from '../shared/ui'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'

export const FILES_PATH = ['', 'api', 'v1', 'files'].join('/')

export const ATTACHMENT_1: AttachmentItem = {
  fileId: '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  name: 'paragon-zakupy.pdf',
  contentType: 'application/pdf',
  sizeBytes: 180 * 1024,
  createdAt: '2026-12-15T10:00:00Z',
}

export const ATTACHMENT_2: AttachmentItem = {
  fileId: '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  name: 'umowa.png',
  contentType: 'image/png',
  sizeBytes: 2048,
  createdAt: '2026-12-16T10:00:00Z',
}

export const UPLOADED_ATTACHMENT: AttachmentItem = {
  fileId: '33333333-cccc-4ccc-8ccc-cccccccccccc',
  name: 'notatka.txt',
  contentType: 'text/plain',
  sizeBytes: 12,
  createdAt: '2026-12-17T10:00:00Z',
}

export interface AttachmentApiState {
  readonly byOwner: Map<string, AttachmentItem[]>
}

export interface AttachmentApi {
  readonly state: AttachmentApiState
  readonly respond: ApiResponder
}

function attachmentsOf(state: AttachmentApiState, ownerId: string): AttachmentItem[] {
  return state.byOwner.get(ownerId) ?? []
}

function parseAttachments(
  request: ApiRequest,
  ownersPath: string,
): { ownerId: string; fileId: string } | null {
  if (!request.url.startsWith(`${ownersPath}/`)) {
    return null
  }

  const rest = request.url.slice(ownersPath.length + 1)
  const [ownerId = '', section = '', fileId = ''] = rest.split('/')

  if (section !== 'attachments') {
    return null
  }

  return { ownerId, fileId }
}

function parseFile(data: unknown): File | null {
  if (typeof FormData === 'undefined' || !(data instanceof FormData)) {
    return null
  }

  const file = data.get('file')

  return file instanceof File ? file : null
}

function createdAttachment(file: File | null): AttachmentItem {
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

function handleAttachment(
  request: ApiRequest,
  state: AttachmentApiState,
  ownersPath: string,
): ApiReply | null {
  const target = parseAttachments(request, ownersPath)

  if (target === null) {
    return null
  }

  const current = attachmentsOf(state, target.ownerId)

  if (request.method === 'GET' && target.fileId === '') {
    return { status: 200, data: current }
  }

  if (request.method === 'POST' && target.fileId === '') {
    const created = createdAttachment(parseFile(request.data))

    state.byOwner.set(target.ownerId, [...current, created])

    return { status: 201, data: created }
  }

  if (request.method === 'DELETE' && target.fileId !== '') {
    state.byOwner.set(
      target.ownerId,
      current.filter((item) => item.fileId !== target.fileId),
    )

    return { status: 204 }
  }

  return null
}

/**
 * An in-memory attachments API for the owners under `ownersPath` (notes, tasks):
 * `<ownersPath>/<id>/attachments[/<fileId>]` and the shared file download.
 */
export function createOwnerAttachmentApi(
  base: ApiResponder,
  ownersPath: string,
  initial: Readonly<Record<string, readonly AttachmentItem[]>> = {},
): AttachmentApi {
  const state: AttachmentApiState = {
    byOwner: new Map(Object.entries(initial).map(([ownerId, items]) => [ownerId, [...items]])),
  }
  const respond: ApiResponder = (request) => {
    if (request.method === 'GET' && request.url.startsWith(`${FILES_PATH}/`)) {
      return { status: 200, data: 'file-body', headers: { 'content-type': 'application/pdf' } }
    }

    return handleAttachment(request, state, ownersPath) ?? base(request)
  }

  return { state, respond }
}
