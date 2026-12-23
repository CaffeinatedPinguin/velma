import type { TFunction } from 'i18next'
import { ApiException } from '../api'
import { ErrorCode } from '../api/generated/enums'

export interface AttachmentItem {
  readonly fileId: string
  readonly name: string
  readonly contentType: string
  readonly sizeBytes: number
  readonly createdAt: string
}

export interface AttachmentOperations {
  readonly list: () => Promise<readonly AttachmentItem[]>
  readonly upload: (
    file: File,
    onProgress: (percent: number) => void,
    signal: AbortSignal,
  ) => Promise<AttachmentItem>
  readonly remove: (fileId: string) => Promise<void>
  readonly download: (item: AttachmentItem) => Promise<void> | void
}

/**
 * Restricts what can be attached: the owner of the files states the types it
 * accepts (the server still decides). Without it every file is offered.
 */
export interface AttachmentTypeRule {
  /** Content types and extensions for the file picker's `accept`, such as `application/pdf` and `.pdf`. */
  readonly accept: readonly string[]
  /** The allowed types in words, shown beside the add button. */
  readonly hint: string
  /** What a rejected file is told. */
  readonly rejected: string
}

export interface AttachmentsProps {
  readonly operations: AttachmentOperations
  /** A preview only lists and downloads. */
  readonly readOnly?: boolean | undefined
  readonly canAdd?: boolean | undefined
  readonly addDisabledReason?: string | undefined
  /** Allowed file types; a file of another type is refused before it is sent. */
  readonly types?: AttachmentTypeRule | undefined
  readonly className?: string | undefined
}

export const AttachmentKind = {
  IMAGE: 'image',
  TEXT: 'text',
  FILE: 'file',
} as const

export type AttachmentKind = (typeof AttachmentKind)[keyof typeof AttachmentKind]

const SIZE_UNITS = ['B', 'KB', 'MB', 'GB'] as const
const SIZE_STEP = 1024
const SIZE_DECIMALS = 1
const PAYLOAD_TOO_LARGE_STATUS = 413

export function attachmentKind(contentType: string): AttachmentKind {
  const type = contentType.toLowerCase()

  if (type.startsWith('image/')) {
    return AttachmentKind.IMAGE
  }

  if (type.startsWith('text/')) {
    return AttachmentKind.TEXT
  }

  return AttachmentKind.FILE
}

export function formatAttachmentSize(sizeBytes: number, language: string): string {
  let value = sizeBytes
  let unitIndex = 0

  while (value >= SIZE_STEP && unitIndex < SIZE_UNITS.length - 1) {
    value /= SIZE_STEP
    unitIndex += 1
  }

  const unit = SIZE_UNITS[unitIndex] ?? SIZE_UNITS[0]
  const formatter = new Intl.NumberFormat(language, {
    maximumFractionDigits: value < SIZE_STEP ? SIZE_DECIMALS : 0,
  })

  return `${formatter.format(value)} ${unit}`
}

function apiStatus(error: unknown): number | undefined {
  return error instanceof ApiException ? error.status : undefined
}

function apiCode(error: unknown): ErrorCode | undefined {
  return error instanceof ApiException ? error.code : undefined
}

function isTooLarge(error: unknown): boolean {
  return (
    apiStatus(error) === PAYLOAD_TOO_LARGE_STATUS || apiCode(error) === ErrorCode.FILE_TOO_LARGE
  )
}

export function uploadErrorMessage(error: unknown, t: TFunction): string {
  if (isTooLarge(error)) {
    return t('error.file_too_large')
  }

  const code = apiCode(error)

  if (code === ErrorCode.FILE_TYPE_NOT_ALLOWED) {
    return t('error.file_type_not_allowed')
  }

  if (code === ErrorCode.FILE_NAME_INVALID) {
    return t('error.file_name_invalid')
  }

  if (code === ErrorCode.NOTE_ARCHIVED || code === ErrorCode.TASK_ARCHIVED) {
    return t('attachments.archivedError')
  }

  return t('attachments.uploadError')
}

/** Whether a file matches one of the accepted content types or extensions. */
export function isAcceptedFile(
  file: Pick<File, 'name' | 'type'>,
  accept: readonly string[],
): boolean {
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()

  return accept.some((rule) => (rule.startsWith('.') ? name.endsWith(rule) : rule === type))
}
