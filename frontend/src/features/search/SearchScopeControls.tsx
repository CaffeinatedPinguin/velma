import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ALL_NOTES_SCOPE, INBOX_NOTES_SCOPE, NoteScopeKind, useNoteLists } from '../notes'
import { useActiveTaskLists } from '../tasks'
import { ALL_TASKS_SCOPE, isTaskScope, sameSearchScope, TaskSearchKind } from './model'
import type { SearchScope } from './model'
import styles from './search.module.css'

interface SearchScopeControlsProps {
  readonly scope: SearchScope
  readonly onChange: (scope: SearchScope) => void
}

interface ScopeEntry {
  readonly id: string
  readonly label: string
  readonly scope: SearchScope
}

function ScopeChips({
  entries,
  scope,
  onChange,
}: SearchScopeControlsProps & { readonly entries: readonly ScopeEntry[] }): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.scopeRow} role="group" aria-label={t('search.scopeLabel')}>
      {entries.map((entry) => (
        <button
          key={entry.id}
          type="button"
          className={styles.scopeChip}
          aria-pressed={sameSearchScope(scope, entry.scope)}
          onClick={() => {
            onChange(entry.scope)
          }}
        >
          {entry.label}
        </button>
      ))}
    </div>
  )
}

function NoteScopeControls(props: SearchScopeControlsProps): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  const entries: ScopeEntry[] = [
    { id: 'all', label: t('search.scope.all'), scope: ALL_NOTES_SCOPE },
    { id: 'inbox', label: t('search.scope.inbox'), scope: INBOX_NOTES_SCOPE },
    ...(lists.data ?? []).map((list) => ({
      id: list.id,
      label: list.name,
      scope: { kind: NoteScopeKind.LIST, listId: list.id },
    })),
  ]

  return <ScopeChips {...props} entries={entries} />
}

/** The API has no scope for the tasks of the Inbox alone, so there is no chip for it. */
function TaskScopeControls(props: SearchScopeControlsProps): ReactElement {
  const { t } = useTranslation()
  const lists = useActiveTaskLists()
  const entries: ScopeEntry[] = [
    { id: 'all', label: t('search.scope.allTasks'), scope: ALL_TASKS_SCOPE },
    ...(lists.data ?? []).map((list) => ({
      id: list.id,
      label: list.name,
      scope: { kind: TaskSearchKind.LIST, listId: list.id },
    })),
  ]

  return <ScopeChips {...props} entries={entries} />
}

export function SearchScopeControls(props: SearchScopeControlsProps): ReactElement {
  return isTaskScope(props.scope) ? (
    <TaskScopeControls {...props} />
  ) : (
    <NoteScopeControls {...props} />
  )
}
