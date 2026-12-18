import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ALL_NOTES_SCOPE, INBOX_NOTES_SCOPE, NoteScopeKind, useNoteLists } from '../notes'
import { sameSearchScope } from './model'
import type { SearchScope } from './model'
import styles from './search.module.css'

interface SearchScopeControlsProps {
  readonly scope: SearchScope
  readonly onChange: (scope: SearchScope) => void
}

function listScope(id: string): SearchScope {
  return { kind: NoteScopeKind.LIST, listId: id }
}

export function SearchScopeControls({ scope, onChange }: SearchScopeControlsProps): ReactElement {
  const { t } = useTranslation()
  const lists = useNoteLists()
  const entries: { readonly id: string; readonly label: string; readonly scope: SearchScope }[] = [
    { id: 'all', label: t('search.scope.all'), scope: ALL_NOTES_SCOPE },
    { id: 'inbox', label: t('search.scope.inbox'), scope: INBOX_NOTES_SCOPE },
    ...(lists.data ?? []).map((list) => ({
      id: list.id,
      label: list.name,
      scope: listScope(list.id),
    })),
  ]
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
