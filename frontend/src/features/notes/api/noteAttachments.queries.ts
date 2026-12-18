import { useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { NoteAttachmentResponse } from '../../../shared/api/generated/types'
import type { AttachmentOperations } from '../../../shared/ui'
import {
  deleteNoteAttachment,
  downloadNoteAttachment,
  listNoteAttachments,
  uploadNoteAttachment,
} from './noteAttachments.api'

const attachmentsKey = (noteId: string) => ['notes', 'attachments', noteId] as const

function mergeAttachments(
  loaded: readonly NoteAttachmentResponse[],
  current: readonly NoteAttachmentResponse[],
  removed: ReadonlySet<string>,
): NoteAttachmentResponse[] {
  const byId = new Map<string, NoteAttachmentResponse>()
  for (const item of loaded) {
    if (!removed.has(item.fileId)) {
      byId.set(item.fileId, item)
    }
  }
  for (const item of current) {
    byId.set(item.fileId, item)
  }
  return [...byId.values()]
}

function addToCache(
  queryClient: QueryClient,
  key: readonly unknown[],
  created: NoteAttachmentResponse,
): void {
  const current = queryClient.getQueryData<NoteAttachmentResponse[]>(key) ?? []
  const items = current.filter((item) => item.fileId !== created.fileId)
  queryClient.setQueryData<NoteAttachmentResponse[]>(key, [...items, created])
}

function removeFromCache(queryClient: QueryClient, key: readonly unknown[], fileId: string): void {
  const current = queryClient.getQueryData<NoteAttachmentResponse[]>(key) ?? []
  const items = current.filter((item) => item.fileId !== fileId)
  queryClient.setQueryData<NoteAttachmentResponse[]>(key, items)
}

function createAttachmentOperations(
  queryClient: QueryClient,
  noteId: string,
): AttachmentOperations {
  const key = attachmentsKey(noteId)
  const removed = new Set<string>()
  return {
    list: () =>
      queryClient.query({
        queryKey: key,
        queryFn: async () => {
          const loaded = await listNoteAttachments(noteId)
          const current = queryClient.getQueryData<NoteAttachmentResponse[]>(key) ?? []
          return mergeAttachments(loaded, current, removed)
        },
      }),
    upload: async (file, onProgress, signal) => {
      const created = await uploadNoteAttachment({ noteId, file, onProgress, signal })
      if (!signal.aborted) {
        addToCache(queryClient, key, created)
      }
      return created
    },
    remove: async (fileId) => {
      await deleteNoteAttachment({ noteId, fileId })
      removed.add(fileId)
      removeFromCache(queryClient, key, fileId)
    },
    download: (item) => downloadNoteAttachment(item.fileId, item.name),
  }
}

export function useNoteAttachmentOperations(noteId: string): AttachmentOperations {
  const queryClient = useQueryClient()
  return useMemo(() => createAttachmentOperations(queryClient, noteId), [noteId, queryClient])
}
