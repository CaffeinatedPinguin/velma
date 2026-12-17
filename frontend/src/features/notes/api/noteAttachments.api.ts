import type { AxiosProgressEvent } from 'axios'
import { operationPath, serverClient } from '../../../shared/api'
import type { NoteAttachmentResponse } from '../../../shared/api/generated/types'

const PERCENT_MAX = 100

export async function listNoteAttachments(noteId: string): Promise<NoteAttachmentResponse[]> {
  const response = await serverClient.get<NoteAttachmentResponse[] | null>(
    operationPath('listNoteAttachments', { id: noteId }),
  )
  return response.data ?? []
}

export interface UploadNoteAttachmentInput {
  readonly noteId: string
  readonly file: File
  readonly onProgress: (percent: number) => void
  readonly signal: AbortSignal
}

function progressPercent(event: AxiosProgressEvent): number | null {
  if (event.total !== undefined && event.total > 0) {
    return Math.min(PERCENT_MAX, Math.round((event.loaded / event.total) * PERCENT_MAX))
  }
  if (event.progress !== undefined) {
    return Math.min(PERCENT_MAX, Math.round(event.progress * PERCENT_MAX))
  }
  return null
}

function reportProgress(event: AxiosProgressEvent, onProgress: (percent: number) => void): void {
  const percent = progressPercent(event)
  if (percent !== null) {
    onProgress(percent)
  }
}

export async function uploadNoteAttachment(
  input: UploadNoteAttachmentInput,
): Promise<NoteAttachmentResponse> {
  const body = new FormData()
  body.append('file', input.file)
  const response = await serverClient.post<NoteAttachmentResponse>(
    operationPath('uploadNoteAttachment', { id: input.noteId }),
    body,
    {
      signal: input.signal,
      onUploadProgress: (event) => {
        reportProgress(event, input.onProgress)
      },
    },
  )
  return response.data
}

export interface DeleteNoteAttachmentInput {
  readonly noteId: string
  readonly fileId: string
}

export async function deleteNoteAttachment(input: DeleteNoteAttachmentInput): Promise<void> {
  await serverClient.delete<unknown>(
    operationPath('deleteNoteAttachment', { id: input.noteId, fileId: input.fileId }),
  )
}

function triggerDownload(blob: Blob, name: string): void {
  if (typeof URL.createObjectURL !== 'function') {
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function responseBlob(data: unknown): Blob {
  if (data instanceof Blob) {
    return data
  }
  return new Blob([typeof data === 'string' ? data : ''])
}

export async function downloadNoteAttachment(fileId: string, name: string): Promise<void> {
  const response = await serverClient.get<Blob>(operationPath('downloadFile', { fileId }), {
    responseType: 'blob',
  })
  triggerDownload(responseBlob(response.data), name)
}
