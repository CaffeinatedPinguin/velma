import { useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { AttachmentItem, AttachmentOperations } from './attachments'
import {
  deleteAttachment,
  downloadAttachment,
  listAttachments,
  uploadAttachment,
} from './attachmentTransport'
import type { AttachmentRoutes } from './attachmentTransport'

/** What differs between the owners of attachments: the routes and the cache namespace. */
export interface AttachmentScope extends AttachmentRoutes {
  /** The cache key without the owner id; the owner id is appended. */
  readonly cacheKey: readonly string[]
}

function mergeAttachments(
  loaded: readonly AttachmentItem[],
  current: readonly AttachmentItem[],
  removed: ReadonlySet<string>,
): AttachmentItem[] {
  const byId = new Map<string, AttachmentItem>()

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
  created: AttachmentItem,
): void {
  const current = queryClient.getQueryData<AttachmentItem[]>(key) ?? []
  const items = current.filter((item) => item.fileId !== created.fileId)

  queryClient.setQueryData<AttachmentItem[]>(key, [...items, created])
}

function removeFromCache(queryClient: QueryClient, key: readonly unknown[], fileId: string): void {
  const current = queryClient.getQueryData<AttachmentItem[]>(key) ?? []
  const items = current.filter((item) => item.fileId !== fileId)

  queryClient.setQueryData<AttachmentItem[]>(key, items)
}

export function createAttachmentOperations(
  queryClient: QueryClient,
  scope: AttachmentScope,
  ownerId: string,
): AttachmentOperations {
  const key = [...scope.cacheKey, ownerId]
  const removed = new Set<string>()

  return {
    list: () =>
      queryClient.query({
        queryKey: key,
        queryFn: async () => {
          const loaded = await listAttachments(scope, ownerId)
          const current = queryClient.getQueryData<AttachmentItem[]>(key) ?? []

          return mergeAttachments(loaded, current, removed)
        },
      }),
    upload: async (file, onProgress, signal) => {
      const created = await uploadAttachment(scope, ownerId, { file, onProgress, signal })

      if (!signal.aborted) {
        addToCache(queryClient, key, created)
      }

      return created
    },
    remove: async (fileId) => {
      await deleteAttachment(scope, ownerId, fileId)
      removed.add(fileId)
      removeFromCache(queryClient, key, fileId)
    },
    download: (item) => downloadAttachment(item.fileId, item.name),
  }
}

/** `scope` must be a module constant: the operations are memoised per owner. */
export function useAttachmentOperations(
  scope: AttachmentScope,
  ownerId: string,
): AttachmentOperations {
  const queryClient = useQueryClient()

  return useMemo(
    () => createAttachmentOperations(queryClient, scope, ownerId),
    [queryClient, scope, ownerId],
  )
}
