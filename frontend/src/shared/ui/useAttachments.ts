import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { uploadErrorMessage } from './attachments'
import type { AttachmentItem, AttachmentOperations } from './attachments'

export interface AttachmentListState {
  readonly items: readonly AttachmentItem[]
  readonly loading: boolean
  readonly failed: boolean
  readonly append: (item: AttachmentItem) => void
  readonly removeItem: (fileId: string) => void
  readonly reload: () => void
}

function appendItem(
  current: readonly AttachmentItem[],
  item: AttachmentItem,
): readonly AttachmentItem[] {
  return [...current.filter((entry) => entry.fileId !== item.fileId), item]
}

function withoutItem(
  current: readonly AttachmentItem[],
  fileId: string,
): readonly AttachmentItem[] {
  return current.filter((entry) => entry.fileId !== fileId)
}

function mergeItems(
  loaded: readonly AttachmentItem[],
  current: readonly AttachmentItem[],
  removed: ReadonlySet<string>,
): readonly AttachmentItem[] {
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

const ListStatus = {
  LOADING: 'loading',
  READY: 'ready',
  FAILED: 'failed',
} as const

type ListStatus = (typeof ListStatus)[keyof typeof ListStatus]

export function useAttachmentList(list: AttachmentOperations['list']): AttachmentListState {
  const [items, setItems] = useState<readonly AttachmentItem[]>([])
  const [status, setStatus] = useState<ListStatus>(ListStatus.LOADING)
  const [attempt, setAttempt] = useState(0)
  const removed = useRef<Set<string>>(new Set())

  useEffect(() => {
    let active = true

    list()
      .then((loaded) => {
        if (active) {
          setItems((current) => mergeItems(loaded, current, removed.current))
          setStatus(ListStatus.READY)
        }
      })
      .catch(() => {
        if (active) {
          setStatus(ListStatus.FAILED)
        }
      })

    return () => {
      active = false
    }
  }, [list, attempt])

  return {
    items,
    loading: status === ListStatus.LOADING,
    failed: status === ListStatus.FAILED,
    append: (item) => {
      setItems((current) => appendItem(current, item))
    },
    removeItem: (fileId) => {
      removed.current.add(fileId)
      setItems((current) => withoutItem(current, fileId))
    },
    reload: () => {
      setStatus(ListStatus.LOADING)
      setAttempt((current) => current + 1)
    },
  }
}

export interface AttachmentUploadState {
  readonly uploading: boolean
  readonly progress: number | null
  readonly error: string | null
  readonly upload: (file: File) => void
}

function useAbortOnUnmount(controller: RefObject<AbortController | null>): void {
  useEffect(
    () => () => {
      controller.current?.abort()
    },
    [controller],
  )
}

interface UploadRunOptions {
  readonly operations: AttachmentOperations
  readonly file: File
  readonly signal: AbortSignal
  readonly onProgress: (percent: number) => void
  readonly onUploaded: (item: AttachmentItem) => void
  readonly onError: (cause: unknown) => void
  readonly onDone: () => void
}

function runUpload(input: UploadRunOptions): void {
  const { signal } = input
  const report = (percent: number): void => {
    if (!signal.aborted) {
      input.onProgress(percent)
    }
  }

  input.operations
    .upload(input.file, report, signal)
    .then((created) => {
      if (!signal.aborted) {
        input.onUploaded(created)
      }
    })
    .catch((cause: unknown) => {
      if (!signal.aborted) {
        input.onError(cause)
      }
    })
    .finally(() => {
      if (!signal.aborted) {
        input.onDone()
      }
    })
}

export function useAttachmentUpload(
  operations: AttachmentOperations,
  onUploaded: (item: AttachmentItem) => void,
): AttachmentUploadState {
  const { t } = useTranslation()
  const controller = useRef<AbortController | null>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  useAbortOnUnmount(controller)
  const upload = (file: File): void => {
    controller.current?.abort()
    const next = new AbortController()

    controller.current = next
    setUploading(true)
    setProgress(0)
    setError(null)
    runUpload({
      operations,
      file,
      signal: next.signal,
      onProgress: setProgress,
      onUploaded,
      onError: (cause) => {
        setError(uploadErrorMessage(cause, t))
      },
      onDone: () => {
        setUploading(false)
        setProgress(null)
      },
    })
  }

  return { uploading, progress, error, upload }
}

export interface AttachmentDeleteState {
  readonly target: AttachmentItem | null
  readonly removing: boolean
  readonly error: string | null
  readonly request: (item: AttachmentItem) => void
  readonly cancel: () => void
  readonly confirm: () => void
}

export function useAttachmentDelete(
  operations: AttachmentOperations,
  onRemoved: (fileId: string) => void,
): AttachmentDeleteState {
  const { t } = useTranslation()
  const [target, setTarget] = useState<AttachmentItem | null>(null)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const request = (item: AttachmentItem): void => {
    setError(null)
    setTarget(item)
  }
  const cancel = (): void => {
    if (!removing) {
      setTarget(null)
    }
  }
  const confirm = (): void => {
    if (target === null || removing) {
      return
    }

    setRemoving(true)
    setError(null)
    operations
      .remove(target.fileId)
      .then(() => {
        onRemoved(target.fileId)
        setTarget(null)
      })
      .catch(() => {
        setError(t('attachments.deleteError'))
        setTarget(null)
      })
      .finally(() => {
        setRemoving(false)
      })
  }

  return { target, removing, error, request, cancel, confirm }
}

export interface AttachmentDownloadState {
  readonly error: string | null
  readonly download: (item: AttachmentItem) => void
}

export function useAttachmentDownload(operations: AttachmentOperations): AttachmentDownloadState {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)
  const download = (item: AttachmentItem): void => {
    setError(null)
    Promise.resolve(operations.download(item)).catch(() => {
      setError(t('attachments.downloadError'))
    })
  }

  return { error, download }
}

export interface AttachmentFocusControl {
  readonly sectionRef: RefObject<HTMLElement | null>
  readonly requestRemove: (item: AttachmentItem) => void
}

interface PendingFocus {
  readonly removedId: string
  readonly nextId: string | null
}

function focusAfterRemove(section: HTMLElement | null, nextId: string | null): void {
  if (section === null) {
    return
  }

  const rows = Array.from(section.querySelectorAll<HTMLElement>('[data-attachment-id]'))
  const row = rows.find((entry) => entry.dataset.attachmentId === nextId)
  const target = row ?? section
  const selector =
    row === undefined ? '[data-attachment-action="add"]' : '[data-attachment-action="download"]'

  target.querySelector<HTMLElement>(selector)?.focus()
}

export function useAttachmentFocus(
  list: AttachmentListState,
  removal: AttachmentDeleteState,
): AttachmentFocusControl {
  const sectionRef = useRef<HTMLElement>(null)
  const pending = useRef<PendingFocus | null>(null)
  const requestRemove = (item: AttachmentItem): void => {
    const index = list.items.findIndex((entry) => entry.fileId === item.fileId)
    const next = list.items[index + 1] ?? list.items[index - 1] ?? null

    pending.current = { removedId: item.fileId, nextId: next?.fileId ?? null }
    removal.request(item)
  }

  useEffect(() => {
    const target = pending.current

    if (target === null || removal.target !== null) {
      return
    }

    pending.current = null
    if (list.items.some((item) => item.fileId === target.removedId)) {
      return
    }

    focusAfterRemove(sectionRef.current, target.nextId)
  }, [list.items, removal.target])

  return { sectionRef, requestRemove }
}
