import type { ReactElement } from 'react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { inspectorStyles } from '../../../shared/ui'
import type { AppendHighlight } from '../components/useNoteModes'
import { utf16Offset } from '../model'
import styles from '../notes.module.css'
import { useNoteLists, useNoteTags } from '../api/notes.queries'

interface NotePreviewContentProps {
  readonly note: NoteResponse
  readonly highlight: AppendHighlight | null
}

/** The text as stored; a freshly appended fragment is marked and scrolled to. */
function Content({ note, highlight }: NotePreviewContentProps): ReactElement {
  const mark = useRef<HTMLElement | null>(null)

  useEffect(() => {
    // Focusing also scrolls the fragment into view.
    mark.current?.focus()
  }, [highlight])
  const text = note.content

  if (highlight === null || highlight.start < 0) {
    return (
      <p className={inspectorStyles.previewText} data-testid="note-content">
        {text}
      </p>
    )
  }

  const start = utf16Offset(text, highlight.start)
  const end = utf16Offset(text, highlight.start + highlight.fragmentLength)

  return (
    <p className={inspectorStyles.previewText} data-testid="note-content">
      {text.slice(0, start)}
      <mark
        ref={mark}
        tabIndex={-1}
        className={styles.appendedMark}
        data-testid="appended-fragment"
      >
        {text.slice(start, end)}
      </mark>
      {text.slice(end)}
    </p>
  )
}

/** The list and the tags of the note, as plain labels. */
function Labels({ note }: { readonly note: NoteResponse }): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  const tags = useNoteTags()
  const list = lists.data?.find((item) => item.id === note.listId)
  const names = (tags.data ?? []).filter((tag) => note.tagIds.includes(tag.id))

  return (
    <p className={styles.previewLabels}>
      <span className={styles.tag}>{list?.name ?? t('notes.detail.inboxName')}</span>
      {names.map((tag) => (
        <span key={tag.id} className={styles.tag}>
          {tag.name}
        </span>
      ))}
    </p>
  )
}

export function NotePreviewContent({ note, highlight }: NotePreviewContentProps): ReactElement {
  return (
    <>
      {note.title === null || note.title === undefined ? null : (
        <h4 className={inspectorStyles.previewTitle}>{note.title}</h4>
      )}
      <Content note={note} highlight={highlight} />
      <Labels note={note} />
    </>
  )
}
