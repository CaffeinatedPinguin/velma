import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { formatNoteDate } from '../format'
import { notePreview, noteTitleText } from '../model'
import styles from '../notes.module.css'
import { NoteMenu } from './NoteMenu'
import { useNoteMenuItems } from './noteMenuItems'
import type { NoteActions } from './noteActions'

export interface NoteRowActions extends NoteActions {
  readonly onOpen: (note: NoteResponse) => void
}

interface NoteRowProps {
  readonly note: NoteResponse
  readonly selected: boolean
  readonly tagNames: ReadonlyMap<string, string>
  readonly actions: NoteRowActions
}

interface NoteTagsProps {
  readonly tagIds: readonly string[]
  readonly names: ReadonlyMap<string, string>
}

function NoteTags({ tagIds, names }: NoteTagsProps): ReactElement | null {
  const visible = tagIds.filter((id) => names.has(id))

  if (visible.length === 0) {
    return null
  }

  return (
    <>
      {visible.map((id) => (
        <span key={id} className={styles.tag}>
          {names.get(id)}
        </span>
      ))}
    </>
  )
}

/** One compact row, built like a task row: the title opens the editor, the menu ends it. */
export function NoteRow({ note, selected, tagNames, actions }: NoteRowProps): ReactElement {
  const { t, i18n } = useTranslation()
  const title = noteTitleText(note, t('notes.list.noTitle'))
  const preview = note.title?.trim() ? notePreview(note) : ''
  const items = useNoteMenuItems(note, actions)

  return (
    <li className={styles.row} data-selected={selected || undefined}>
      <button
        type="button"
        className={styles.rowBody}
        aria-current={selected ? 'true' : undefined}
        onClick={() => {
          actions.onOpen(note)
        }}
      >
        <span className={styles.rowName}>
          {title}
          {preview === '' ? null : <span className={styles.rowPreview}>{preview}</span>}
        </span>
        <NoteTags tagIds={note.tagIds} names={tagNames} />
        <span className={styles.rowMeta}>{formatNoteDate(note.updatedAt, i18n.language)}</span>
      </button>
      <NoteMenu label={t('notes.actions.menuLabel', { title })} items={items} />
    </li>
  )
}
