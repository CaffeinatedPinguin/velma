import { Link, useNavigate } from '@tanstack/react-router'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { SearchNoteResponse, SearchResponse } from '../../shared/api/generated/types'
import { useBusinessDate } from '../../shared/date'
import { RoutePath } from '../../shared/routing/paths'
import { noteTitleText } from '../notes'
import { TaskListResultRow, TaskResultRow } from '../tasks'
import { searchSnippet, TaskSearchKind } from './model'
import type { TaskSearchScope } from './model'
import { TagResults } from './TagResults'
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

interface ResultSectionProps {
  readonly title: string
  readonly count: number
  readonly listClass?: string | undefined
  readonly children: ReactNode
}

function ResultSection({
  title,
  count,
  listClass,
  children,
}: ResultSectionProps): ReactElement | null {
  if (count === 0) {
    return null
  }

  return (
    <section className={styles.section} aria-label={title}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        <span className={styles.count}>({count})</span>
      </div>
      <ul className={[styles.list, listClass].filter(Boolean).join(' ')}>{children}</ul>
    </section>
  )
}

function ResultsStatus({ text }: { readonly text: string }): ReactElement {
  return (
    <p className={styles.srOnly} role="status">
      {text}
    </p>
  )
}

function TagSection({ data }: { readonly data: SearchResponse }): ReactElement {
  const { t } = useTranslation()

  return (
    <ResultSection title={t('search.tags')} count={data.tags.length} listClass={styles.tagResults}>
      <TagResults tags={data.tags} />
    </ResultSection>
  )
}

export function NoteSearchResults({ data }: { readonly data: SearchResponse }): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.results}>
      <ResultsStatus
        text={t('search.resultsCount', { notes: data.notes.length, tags: data.tags.length })}
      />
      <ResultSection title={t('search.notes')} count={data.notes.length}>
        {data.notes.map((note) => (
          <NoteResult key={note.id} note={note} />
        ))}
      </ResultSection>
      <TagSection data={data} />
    </div>
  )
}

interface TaskSearchResultsProps {
  readonly data: SearchResponse
  readonly scope: TaskSearchScope
  readonly timeZone: string
}

/** The rows belong to the tasks feature, so a found task looks like any other. */
export function TaskSearchResults({ data, scope, timeZone }: TaskSearchResultsProps): ReactElement {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const today = useBusinessDate(timeZone)
  const status = scope.kind === TaskSearchKind.LIST ? 'search.listTasksCount' : 'search.tasksCount'

  return (
    <div className={styles.results}>
      <ResultsStatus
        text={t(status, {
          tasks: data.tasks.length,
          lists: data.taskLists.length,
          tags: data.tags.length,
        })}
      />
      <ResultSection title={t('search.tasks')} count={data.tasks.length}>
        {data.tasks.map((task) => (
          <TaskResultRow
            key={task.id}
            task={task}
            today={today}
            onOpen={(taskId) => {
              void navigate({ to: RoutePath.TASK_DETAIL, params: { taskId } })
            }}
          />
        ))}
      </ResultSection>
      <ResultSection title={t('search.lists')} count={data.taskLists.length}>
        {data.taskLists.map((list) => (
          <TaskListResultRow key={list.id} list={list} />
        ))}
      </ResultSection>
      <TagSection data={data} />
    </div>
  )
}
