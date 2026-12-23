import { Button, Progress, Stack, Text } from '@mantine/core'
import { IconPaperclip, IconTrash } from '@tabler/icons-react'
import type { ChangeEvent, ReactElement, RefObject } from 'react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog } from './AppDialog'
import { AttachmentList } from './AttachmentsList'
import { useAllowedTypes } from './useAllowedTypes'
import type { AllowedTypes } from './useAllowedTypes'
import { DialogFooter } from './DialogFooter'
import type { AttachmentItem, AttachmentsProps } from './attachments'
import styles from './attachments.module.css'
import {
  useAttachmentDelete,
  useAttachmentDownload,
  useAttachmentFocus,
  useAttachmentList,
  useAttachmentUpload,
} from './useAttachments'
import type {
  AttachmentDeleteState,
  AttachmentListState,
  AttachmentUploadState,
} from './useAttachments'

function UploadProgress({ progress }: { readonly progress: number | null }): ReactElement {
  const { t } = useTranslation()
  const value = progress ?? 0

  return (
    <div className={styles.progress}>
      <Progress value={value} aria-label={t('attachments.uploading')} />
      <span className={styles.progressText} data-testid="attachment-progress">
        {t('attachments.progress', { percent: Math.round(value) })}
      </span>
    </div>
  )
}

interface AttachmentUploadProps {
  readonly upload: AttachmentUploadState
  readonly allowed: boolean
  readonly disabledReason: string | undefined
  readonly types: AllowedTypes
}

function chooseFile(event: ChangeEvent<HTMLInputElement>, onFile: (file: File) => void): void {
  const file = event.currentTarget.files?.[0]

  event.currentTarget.value = ''
  if (file !== undefined) {
    onFile(file)
  }
}

interface FilePickerProps {
  readonly inputRef: RefObject<HTMLInputElement | null>
  readonly disabled: boolean
  readonly accept: string | undefined
  readonly onFile: (file: File) => void
}

function FilePicker({ inputRef, disabled, accept, onFile }: FilePickerProps): ReactElement {
  const { t } = useTranslation()

  return (
    <input
      ref={inputRef}
      className={styles.fileInput}
      type="file"
      accept={accept}
      aria-label={t('attachments.add')}
      disabled={disabled}
      onChange={(event) => {
        chooseFile(event, onFile)
      }}
    />
  )
}

function AttachmentUpload({
  upload,
  allowed,
  disabledReason,
  types,
}: AttachmentUploadProps): ReactElement {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  const disabled = !allowed || upload.uploading

  return (
    <div className={styles.upload}>
      {upload.uploading ? <UploadProgress progress={upload.progress} /> : null}
      <button
        type="button"
        className={styles.addButton}
        data-attachment-action="add"
        disabled={disabled}
        title={allowed ? undefined : disabledReason}
        onClick={() => {
          input.current?.click()
        }}
      >
        <IconPaperclip size="1rem" aria-hidden />
        {t('attachments.add')}
      </button>
      {types.hint === undefined ? null : <span className={styles.hint}>{types.hint}</span>}
      <FilePicker
        inputRef={input}
        disabled={disabled}
        accept={types.accept}
        onFile={(file) => {
          types.choose(file, upload.upload)
        }}
      />
    </div>
  )
}

interface AttachmentDeleteDialogProps {
  readonly item: AttachmentItem
  readonly removing: boolean
  readonly onCancel: () => void
  readonly onConfirm: () => void
}

function AttachmentDeleteDialog({
  item,
  removing,
  onCancel,
  onConfirm,
}: AttachmentDeleteDialogProps): ReactElement {
  const { t } = useTranslation()

  return (
    <AppDialog title={t('attachments.removeTitle')} onClose={onCancel} icon={IconTrash}>
      <Stack gap="md">
        <Text size="sm">{t('attachments.removeText', { name: item.name })}</Text>
        <DialogFooter>
          <Button variant="default" disabled={removing} onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          <Button color="red" loading={removing} onClick={onConfirm}>
            {t('attachments.removeConfirm')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}

function AttachmentError({ message }: { readonly message: string | null }): ReactElement | null {
  if (message === null) {
    return null
  }

  return (
    <p className={styles.error} role="alert">
      {message}
    </p>
  )
}

function AttachmentDeletePrompt({
  state,
}: {
  readonly state: AttachmentDeleteState
}): ReactElement | null {
  if (state.target === null) {
    return null
  }

  return (
    <AttachmentDeleteDialog
      item={state.target}
      removing={state.removing}
      onCancel={state.cancel}
      onConfirm={state.confirm}
    />
  )
}

interface AttachmentsViewProps {
  readonly className: string | undefined
  /** Missing for a preview, which only lists and downloads. */
  readonly adding: { readonly allowed: boolean; readonly reason: string | undefined } | null
  readonly list: AttachmentListState
  readonly upload: AttachmentUploadState
  readonly removal: AttachmentDeleteState
  readonly error: string | null
  readonly download: (item: AttachmentItem) => void
  readonly types: AllowedTypes
}

function AttachmentsView({
  className,
  adding,
  list,
  upload,
  removal,
  error,
  download,
  types,
}: AttachmentsViewProps): ReactElement {
  const { t, i18n } = useTranslation()
  const { sectionRef, requestRemove } = useAttachmentFocus(list, removal)
  const sectionClass = [styles.attachments, className].filter(Boolean).join(' ')

  return (
    <section
      ref={sectionRef}
      className={sectionClass}
      aria-label={t('attachments.title')}
      data-testid="attachments"
    >
      <h3 className={styles.heading}>{t('attachments.title')}</h3>
      <AttachmentList
        list={list}
        language={i18n.language}
        onDownload={download}
        onRemove={adding === null ? undefined : requestRemove}
      />
      <AttachmentError message={error} />
      {adding === null ? null : (
        <AttachmentUpload
          upload={upload}
          allowed={adding.allowed}
          disabledReason={adding.reason}
          types={types}
        />
      )}
      <AttachmentDeletePrompt state={removal} />
    </section>
  )
}

export function Attachments({
  operations,
  readOnly = false,
  canAdd = true,
  addDisabledReason,
  types,
  className,
}: AttachmentsProps): ReactElement {
  const list = useAttachmentList(operations.list)
  const upload = useAttachmentUpload(operations, list.append)
  const removal = useAttachmentDelete(operations, list.removeItem)
  const download = useAttachmentDownload(operations)
  const allowed = useAllowedTypes(types)
  const error = allowed.refused ?? upload.error ?? removal.error ?? download.error

  return (
    <AttachmentsView
      className={className}
      adding={readOnly ? null : { allowed: canAdd, reason: addDisabledReason }}
      list={list}
      upload={upload}
      removal={removal}
      error={error}
      download={download.download}
      types={allowed}
    />
  )
}
