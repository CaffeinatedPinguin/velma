import type { AxiosProgressEvent } from 'axios'
import { operationPath, serverClient } from '../api'
import type { OperationId } from '../api/generated/contract'
import type { AttachmentItem } from './attachments'

const PERCENT_MAX = 100

/** The three operations that address the attachments of one owner (a note, a task). */
export interface AttachmentRoutes {
  readonly list: OperationId
  readonly upload: OperationId
  readonly remove: OperationId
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

export async function listAttachments(
  routes: AttachmentRoutes,
  ownerId: string,
): Promise<AttachmentItem[]> {
  const response = await serverClient.get<AttachmentItem[] | null>(
    operationPath(routes.list, { id: ownerId }),
  )

  return response.data ?? []
}

export interface UploadAttachmentInput {
  readonly file: File
  readonly onProgress: (percent: number) => void
  readonly signal: AbortSignal
}

export async function uploadAttachment(
  routes: AttachmentRoutes,
  ownerId: string,
  input: UploadAttachmentInput,
): Promise<AttachmentItem> {
  const body = new FormData()

  body.append('file', input.file)
  const response = await serverClient.post<AttachmentItem>(
    operationPath(routes.upload, { id: ownerId }),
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

export async function deleteAttachment(
  routes: AttachmentRoutes,
  ownerId: string,
  fileId: string,
): Promise<void> {
  await serverClient.delete<unknown>(operationPath(routes.remove, { id: ownerId, fileId }))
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

export async function downloadAttachment(fileId: string, name: string): Promise<void> {
  const response = await serverClient.get<Blob>(operationPath('downloadFile', { fileId }), {
    responseType: 'blob',
  })

  triggerDownload(responseBlob(response.data), name)
}
