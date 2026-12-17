import { IconSearch } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl } from '../../../shared/ui'
import { NotesArchiveView, NoteScopeKind } from '../model'
import type { NoteScope } from '../model'
import styles from '../notes.module.css'

interface NotesHeaderProps {
  readonly title: string
  readonly count: number
  readonly scope: NoteScope
  readonly phone: boolean
  readonly archiveView: NotesArchiveView
  readonly onArchiveChange: (value: NotesArchiveView) => void
}

function SearchLink({ scope }: { readonly scope: NoteScope }): ReactElement {
  const { t } = useTranslation()
  const label = t('notes.header.search')
  if (scope.kind === NoteScopeKind.LIST) {
    return (
      <Link
        to="/search"
        search={{ listId: scope.listId }}
        className={styles.searchLink}
        aria-label={label}
      >
        <IconSearch size="1.25rem" aria-hidden />
      </Link>
    )
  }
  if (scope.kind === NoteScopeKind.INBOX) {
    return (
      <Link to="/search" search={{ inbox: '1' }} className={styles.searchLink} aria-label={label}>
        <IconSearch size="1.25rem" aria-hidden />
      </Link>
    )
  }
  return (
    <Link to="/search" search={{}} className={styles.searchLink} aria-label={label}>
      <IconSearch size="1.25rem" aria-hidden />
    </Link>
  )
}

export function NotesHeader({
  title,
  count,
  scope,
  phone,
  archiveView,
  onArchiveChange,
}: NotesHeaderProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      <span className={styles.count}>{t('notes.list.count', { count })}</span>
      {phone ? <SearchLink scope={scope} /> : null}
      <div className={styles.headerControl}>
        <ChoiceSegmentedControl<NotesArchiveView>
          label={t('notes.archive.label')}
          value={archiveView}
          options={[
            { value: NotesArchiveView.ACTIVE, label: t('notes.archive.active') },
            { value: NotesArchiveView.ARCHIVED, label: t('notes.archive.archived') },
          ]}
          onChange={onArchiveChange}
        />
      </div>
    </div>
  )
}
