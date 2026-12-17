import { Link } from '@tanstack/react-router'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type {
  SearchNoteResponse,
  SearchResponse,
  SearchTagResponse,
} from '../../shared/api/generated/types'
import { noteTitleText } from '../notes'
import { searchSnippet } from './model'
import styles from './search.module.css'

interface SearchNoteLinkProps {
  readonly note: SearchNoteResponse
  readonly children: ReactNode
}

function SearchNoteLink({ note, children }: SearchNoteLinkProps): ReactElement {
  if (note.listId === null || note.listId === undefined) {
    return (
      <Link to="/notes/inbox" search={{ note: note.id }} className={styles.itemLink}>
        {children}
      </Link>
    )
  }
  return (
    <Link
      to="/notes/$listId"
      params={{ listId: note.listId }}
      search={{ note: note.id }}
      className={styles.itemLink}
    >
      {children}
    </Link>
  )
}

function NoteResult({ note }: { readonly note: SearchNoteResponse }): ReactElement {
  const { t } = useTranslation()
  const title = noteTitleText(note, t('notes.list.noTitle'))
  const preview = searchSnippet(note.content)
  return (
    <li className={styles.item}>
      <SearchNoteLink note={note}>
        <span className={styles.itemTitle}>
          <span>{title}</span>
          {note.archived ? <span className={styles.archived}>{t('search.archived')}</span> : null}
        </span>
        <span className={styles.preview}>{preview}</span>
      </SearchNoteLink>
    </li>
  )
}

function TagResult({ tag }: { readonly tag: SearchTagResponse }): ReactElement {
  return (
    <li className={styles.item}>
      <Link to="/tags" className={[styles.itemLink, styles.tagResult].join(' ')}>
        <span className={styles.hash} aria-hidden>
          #
        </span>
        <span>{tag.name}</span>
      </Link>
    </li>
  )
}

interface ResultSectionProps {
  readonly title: string
  readonly count: number
  readonly children: ReactNode
}

function ResultSection({ title, count, children }: ResultSectionProps): ReactElement {
  return (
    <section className={styles.section} aria-label={title}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        <span className={styles.count}>({count})</span>
      </div>
      <ul className={styles.list}>{children}</ul>
    </section>
  )
}

export function SearchResults({ data }: { readonly data: SearchResponse }): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.results}>
      <p className={styles.srOnly} role="status">
        {t('search.resultsCount', { notes: data.notes.length, tags: data.tags.length })}
      </p>
      {data.notes.length === 0 ? null : (
        <ResultSection title={t('search.notes')} count={data.notes.length}>
          {data.notes.map((note) => (
            <NoteResult key={note.id} note={note} />
          ))}
        </ResultSection>
      )}
      {data.tags.length === 0 ? null : (
        <ResultSection title={t('search.tags')} count={data.tags.length}>
          {data.tags.map((tag) => (
            <TagResult key={tag.id} tag={tag} />
          ))}
        </ResultSection>
      )}
    </div>
  )
}
