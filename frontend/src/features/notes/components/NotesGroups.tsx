import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import styles from '../notes.module.css'
import { NoteRow } from './NoteRow'
import type { NoteRowActions } from './NoteRow'

interface NoteGroupProps {
  readonly title: string
  readonly notes: readonly NoteResponse[]
  readonly selectedId: string | null
  readonly phone: boolean
  readonly tagNames: ReadonlyMap<string, string>
  readonly actions: NoteRowActions
}

function NoteGroup({
  title,
  notes,
  selectedId,
  phone,
  tagNames,
  actions,
}: NoteGroupProps): ReactElement {
  return (
    <section className={styles.group} aria-label={title}>
      <div className={styles.groupHeader}>
        <h2 className={styles.groupTitle}>{title}</h2>
        <span className={styles.groupCount}>{notes.length}</span>
      </div>
      <ul className={styles.rows}>
        {notes.map((note) => (
          <NoteRow
            key={note.id}
            note={note}
            selected={selectedId === note.id}
            phone={phone}
            tagNames={tagNames}
            actions={actions}
          />
        ))}
      </ul>
    </section>
  )
}

interface NotesGroupsProps {
  readonly notes: readonly NoteResponse[]
  readonly selectedId: string | null
  readonly phone: boolean
  readonly tagNames: ReadonlyMap<string, string>
  readonly actions: NoteRowActions
}

export function NotesGroups({
  notes,
  selectedId,
  phone,
  tagNames,
  actions,
}: NotesGroupsProps): ReactElement {
  const { t } = useTranslation()
  const pinned = notes.filter((note) => note.pinned)
  const rest = notes.filter((note) => !note.pinned)
  return (
    <>
      {pinned.length === 0 ? null : (
        <NoteGroup
          title={t('notes.list.groups.pinned')}
          notes={pinned}
          selectedId={selectedId}
          phone={phone}
          tagNames={tagNames}
          actions={actions}
        />
      )}
      {rest.length === 0 ? null : (
        <NoteGroup
          title={t('notes.list.groups.others')}
          notes={rest}
          selectedId={selectedId}
          phone={phone}
          tagNames={tagNames}
          actions={actions}
        />
      )}
    </>
  )
}
