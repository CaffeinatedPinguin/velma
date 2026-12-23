import { useMediaQuery } from '@mantine/hooks'
import { IconX } from '@tabler/icons-react'
import { useNavigate } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { MOBILE_QUERY } from '../../shared/ui'
import { useSearchResults } from './api/search.queries'
import { pageSearchFor, pathForScope, SEARCH_ROUTE_PATH } from './model'
import type { SearchScope } from './model'
import { SearchInput } from './SearchInput'
import { SearchScopeControls } from './SearchScopeControls'
import { SearchBody } from './SearchStates'
import { SearchSuggestions } from './SearchSuggestions'
import { useSearchDraft } from './useSearchDraft'
import styles from './search.module.css'

const CLOSE_ICON_SIZE = '1.25rem'

interface SearchScreenProps {
  readonly query: string
  readonly scope: SearchScope
  readonly timeZone: string
}

interface SearchHeaderProps {
  readonly value: string
  readonly onChange: (value: string) => void
  readonly onCommit: (value: string) => void
  readonly onClose: () => void
}

function CloseButton({ onClose }: { readonly onClose: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <button
      type="button"
      className={styles.iconButton}
      aria-label={t('search.close')}
      onClick={onClose}
    >
      <IconX size={CLOSE_ICON_SIZE} aria-hidden />
    </button>
  )
}

function SearchHeader({ value, onChange, onCommit, onClose }: SearchHeaderProps): ReactElement {
  const escape = (): void => {
    if (value === '') {
      onClose()

      return
    }

    onCommit('')
  }

  return (
    <div className={styles.phoneHeader}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          onCommit(value)
        }}
      >
        <SearchInput
          value={value}
          onChange={onChange}
          onEnter={() => {
            onCommit(value)
          }}
          onEscape={escape}
          onClear={() => {
            onCommit('')
          }}
        />
      </form>
      <SearchSuggestions query={value} onPick={onCommit} />
      <CloseButton onClose={onClose} />
    </div>
  )
}

export function SearchScreen({ query, scope, timeZone }: SearchScreenProps): ReactElement {
  const { t } = useTranslation()
  const phone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const navigate = useNavigate()
  const draft = useSearchDraft(query, (next) => {
    void navigate({ to: SEARCH_ROUTE_PATH, search: pageSearchFor(next, scope), replace: true })
  })
  const result = useSearchResults(query, scope)
  const changeScope = (next: SearchScope): void => {
    void navigate({ to: SEARCH_ROUTE_PATH, search: pageSearchFor(query, next), replace: false })
  }

  return (
    <div className={styles.page}>
      {phone ? (
        <SearchHeader
          value={draft.value}
          onChange={draft.change}
          onCommit={draft.commit}
          onClose={() => {
            void navigate({ to: pathForScope(scope) })
          }}
        />
      ) : null}
      <SearchScopeControls scope={scope} onChange={changeScope} />
      <section
        className={styles.resultsRegion}
        role="region"
        aria-label={t('search.resultsRegion')}
        aria-live="polite"
      >
        <SearchBody query={query} scope={scope} timeZone={timeZone} result={result} />
      </section>
    </div>
  )
}
