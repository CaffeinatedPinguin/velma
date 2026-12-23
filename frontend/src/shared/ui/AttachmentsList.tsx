import { Button, Skeleton } from '@mantine/core'
import { IconDownload, IconFile, IconFileText, IconPhoto, IconTrash } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { AttachmentKind, attachmentKind, formatAttachmentSize } from './attachments'
import type { AttachmentItem } from './attachments'
import styles from './attachments.module.css'
import type { AttachmentListState } from './useAttachments'

function AttachmentTypeIcon({ contentType }: { readonly contentType: string }): ReactElement {
  const kind = attachmentKind(contentType)

  if (kind === AttachmentKind.IMAGE) {
    return (
      <span className={styles.icon} data-kind={kind}>
        <IconPhoto size="1.125rem" aria-hidden />
      </span>
    )
  }

  if (kind === AttachmentKind.TEXT) {
    return (
      <span className={styles.icon} data-kind={kind}>
        <IconFileText size="1.125rem" aria-hidden />
      </span>
    )
  }

  return (
    <span className={styles.icon} data-kind={kind}>
      <IconFile size="1.125rem" aria-hidden />
    </span>
  )
}

interface AttachmentRowActionsProps {
  readonly item: AttachmentItem
  readonly onDownload: (item: AttachmentItem) => void
  readonly onRemove: ((item: AttachmentItem) => void) | undefined
}

function AttachmentRowActions({
  item,
  onDownload,
  onRemove,
}: AttachmentRowActionsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <span className={styles.actions}>
      <button
        type="button"
        className={styles.rowAction}
        data-attachment-action="download"
        aria-label={t('attachments.downloadLabel', { name: item.name })}
        title={t('attachments.downloadLabel', { name: item.name })}
        onClick={() => {
          onDownload(item)
        }}
      >
        <IconDownload size="1rem" aria-hidden />
        {t('attachments.download')}
      </button>
      {onRemove === undefined ? null : (
        <button
          type="button"
          className={styles.rowAction}
          data-danger="true"
          aria-label={t('attachments.removeLabel', { name: item.name })}
          title={t('attachments.removeLabel', { name: item.name })}
          onClick={() => {
            onRemove(item)
          }}
        >
          <IconTrash size="1rem" aria-hidden />
          {t('attachments.remove')}
        </button>
      )}
    </span>
  )
}

interface AttachmentRowProps {
  readonly item: AttachmentItem
  readonly language: string
  readonly onDownload: (item: AttachmentItem) => void
  readonly onRemove: ((item: AttachmentItem) => void) | undefined
}

function AttachmentRow({ item, language, onDownload, onRemove }: AttachmentRowProps): ReactElement {
  return (
    <li className={styles.row} data-testid="attachment-row" data-attachment-id={item.fileId}>
      <AttachmentTypeIcon contentType={item.contentType} />
      <span className={styles.name} title={item.name}>
        {item.name}
      </span>
      <span className={styles.size}>{formatAttachmentSize(item.sizeBytes, language)}</span>
      <AttachmentRowActions item={item} onDownload={onDownload} onRemove={onRemove} />
    </li>
  )
}

interface AttachmentListProps {
  readonly list: AttachmentListState
  readonly language: string
  readonly onDownload: (item: AttachmentItem) => void
  readonly onRemove: ((item: AttachmentItem) => void) | undefined
}

export function AttachmentList({
  list,
  language,
  onDownload,
  onRemove,
}: AttachmentListProps): ReactElement {
  const { t } = useTranslation()

  if (list.loading) {
    return <Skeleton height="2.25rem" />
  }

  if (list.failed) {
    return (
      <div className={styles.loadError} role="alert">
        <span>{t('attachments.loadError')}</span>
        <Button variant="default" size="compact-sm" onClick={list.reload}>
          {t('common.tryAgain')}
        </Button>
      </div>
    )
  }

  if (list.items.length === 0) {
    return <p className={styles.empty}>{t('attachments.empty')}</p>
  }

  return (
    <ul className={styles.list}>
      {list.items.map((item) => (
        <AttachmentRow
          key={item.fileId}
          item={item}
          language={language}
          onDownload={onDownload}
          onRemove={onRemove}
        />
      ))}
    </ul>
  )
}
