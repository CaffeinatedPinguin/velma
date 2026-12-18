import { Alert, Button, Skeleton, Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { useNote, useNoteLists, useNoteTags } from '../api/notes.queries'
import { formatNoteDate } from '../format'
import { noteTitleText, utf16Offset } from '../model'
import styles from '../notes.module.css'
import { NoteAttachments } from './NoteAttachments'
import { NoteMenu } from './NoteMenu'
import { useNoteMenuItems } from './noteMenuItems'
import type { NoteActions } from './noteActions'

export interface AppendHighlight {
  readonly noteId: string
  readonly start: number
  readonly fragmentLength: number
}

export interface NoteDetailActions extends NoteActions {
  readonly onClose: () => void
}

interface NoteDetailProps {
  readonly noteId: string
  readonly highlight: AppendHighlight | null
  readonly actions: NoteDetailActions
}

interface NoteContentProps {
  readonly content: string
  readonly highlight: AppendHighlight | null
}

function NoteContent({ content, highlight }: NoteContentProps): ReactElement {
  const mark = useRef<HTMLElement | null>(null)
  const valid = highlight !== null && highlight.start >= 0
  useEffect(() => {
    if (valid) {
      mark.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [valid, highlight])
  if (!valid) {
    return (
      <div
        className={styles.detailContent}
        style={{ whiteSpace: 'pre-wrap' }}
        data-testid="note-content"
      >
        {content}
      </div>
    )
  }
  const start = utf16Offset(content, highlight.start)
  const end = utf16Offset(content, highlight.start + highlight.fragmentLength)
  return (
    <div
      className={styles.detailContent}
      style={{ whiteSpace: 'pre-wrap' }}
      data-testid="note-content"
    >
      {content.slice(0, start)}
      <mark ref={mark} className={styles.appendedMark} data-testid="appended-fragment">
        {content.slice(start, end)}
      </mark>
      {content.slice(end)}
    </div>
  )
}

interface DetailHeaderProps {
  readonly note: NoteResponse
  readonly actions: NoteDetailActions
}

function DetailHeader({ note, actions }: DetailHeaderProps): ReactElement {
  const { t } = useTranslation()
  const items = useNoteMenuItems(note, actions)
  const title = noteTitleText(note, t('notes.list.noTitle'))
  return (
    <div className={styles.paneHeader}>
      <span className={styles.paneHeaderTitle}>{t('notes.detail.title')}</span>
      <NoteMenu label={t('notes.actions.menuLabel', { title })} items={items} />
      <Button variant="subtle" size="compact-sm" onClick={actions.onClose}>
        {t('common.close')}
      </Button>
    </div>
  )
}

function DetailMeta({ note }: { readonly note: NoteResponse }): ReactElement {
  const { t, i18n } = useTranslation()
  const tags = useNoteTags()
  const lists = useNoteLists()
  const names = (tags.data ?? [])
    .filter((tag) => note.tagIds.includes(tag.id))
    .map((tag) => tag.name)
  const listName =
    note.listId === null || note.listId === undefined
      ? t('notes.detail.inboxName')
      : (lists.data?.find((list) => list.id === note.listId)?.name ?? t('notes.list.listFallback'))
  const updated = formatNoteDate(note.updatedAt, i18n.language)
  const created = formatNoteDate(note.createdAt, i18n.language)
  const meta = t('notes.detail.meta', {
    list: listName,
    updated: t('notes.detail.updated', { date: updated }),
    created: t('notes.detail.created', { date: created }),
  })
  return (
    <div className={styles.detailMeta}>
      {names.map((name) => (
        <span key={name} className={styles.tag}>
          {name}
        </span>
      ))}{' '}
      {meta}
    </div>
  )
}

interface DetailBodyProps {
  readonly note: NoteResponse
  readonly highlight: AppendHighlight | null
}

function DetailBody({ note, highlight }: DetailBodyProps): ReactElement {
  const { t } = useTranslation()
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    titleRef.current?.focus()
  }, [])
  return (
    <div className={styles.paneBody}>
      <h2 ref={titleRef} tabIndex={-1} className={styles.detailTitle}>
        {noteTitleText(note, t('notes.list.noTitle'))}
        {note.archived ? (
          <span className={styles.tag}>{t('notes.detail.archivedBadge')}</span>
        ) : null}
      </h2>
      <DetailMeta note={note} />
      {note.archived ? <p className={styles.detailHint}>{t('notes.detail.archivedHint')}</p> : null}
      <NoteContent
        content={note.content}
        highlight={highlight?.noteId === note.id ? highlight : null}
      />
      <div className={styles.detailAttachments}>
        <NoteAttachments key={note.id} note={note} />
      </div>
    </div>
  )
}

interface DetailFooterProps {
  readonly note: NoteResponse
  readonly actions: NoteDetailActions
}

function DetailFooter({ note, actions }: DetailFooterProps): ReactElement {
  const { t } = useTranslation()
  const hint = t('notes.detail.archivedHint')
  return (
    <div className={styles.footer}>
      <button
        type="button"
        className={styles.footerButton}
        disabled={note.archived}
        title={note.archived ? hint : undefined}
        onClick={() => {
          actions.onAppend(note)
        }}
      >
        {t('notes.actions.append')}
      </button>
      <button
        type="button"
        className={styles.footerButton}
        data-accent="true"
        disabled={note.archived}
        title={note.archived ? hint : undefined}
        onClick={() => {
          actions.onEdit(note)
        }}
      >
        {t('notes.actions.edit')}
      </button>
    </div>
  )
}

interface DetailErrorProps {
  readonly error: Error
  readonly onRetry: () => void
}

function DetailError({ error, onRetry }: DetailErrorProps): ReactElement {
  const { t } = useTranslation()
  if (isNotFoundException(error)) {
    return <p className={styles.empty}>{t('notes.detail.notFound')}</p>
  }
  return (
    <Alert color="red" title={t('notes.detail.loadError')}>
      <Button variant="default" onClick={onRetry}>
        {t('notes.list.retry')}
      </Button>
    </Alert>
  )
}

function DetailLoading(): ReactElement {
  return (
    <Stack gap="sm" className={styles.paneBody}>
      <Skeleton height="1.5rem" width="60%" />
      <Skeleton height="1rem" width="40%" />
      <Skeleton height="5rem" />
    </Stack>
  )
}

export function NoteDetail({ noteId, highlight, actions }: NoteDetailProps): ReactElement {
  const note = useNote(noteId)
  let body: ReactElement
  if (note.isPending) {
    body = <DetailLoading />
  } else if (note.isError) {
    body = (
      <DetailError
        error={note.error}
        onRetry={() => {
          void note.refetch()
        }}
      />
    )
  } else {
    body = (
      <>
        <DetailHeader note={note.data} actions={actions} />
        <DetailBody note={note.data} highlight={highlight} />
        <DetailFooter note={note.data} actions={actions} />
      </>
    )
  }
  return <div className={styles.detailPane}>{body}</div>
}
