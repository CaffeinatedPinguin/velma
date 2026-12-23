import { useNavigate, useRouterState } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import {
  pageSearchFor,
  parseSearchString,
  scopeFromPageSearch,
  searchScopeFromPath,
  SEARCH_ROUTE_PATH,
} from './model'
import { SearchInput } from './SearchInput'
import { SearchSuggestions } from './SearchSuggestions'
import { useSearchDraft } from './useSearchDraft'
import type { SearchDraft } from './useSearchDraft'
import styles from './search.module.css'

function DesktopSearchForm({ draft }: { readonly draft: SearchDraft }): ReactElement {
  const submit = (): void => {
    draft.commit(draft.value)
  }
  const escape = (): void => {
    if (draft.value !== '') {
      draft.commit('')
    }
  }

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <SearchInput
        value={draft.value}
        onChange={draft.change}
        onEnter={submit}
        onEscape={escape}
        onClear={() => {
          draft.commit('')
        }}
      />
    </form>
  )
}

export function DesktopSearch(): ReactElement {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const searchStr = useRouterState({ select: (state) => state.location.searchStr })
  const onSearchRoute = pathname === SEARCH_ROUTE_PATH
  const parsed = parseSearchString(searchStr)
  const urlQuery = onSearchRoute ? (parsed.q ?? '') : ''
  const scope = onSearchRoute ? scopeFromPageSearch(parsed) : searchScopeFromPath(pathname)
  const draft = useSearchDraft(urlQuery, (next) => {
    void navigate({
      to: SEARCH_ROUTE_PATH,
      search: pageSearchFor(next, scope),
      replace: onSearchRoute,
    })
  })

  return (
    <div className={styles.topSearch}>
      <DesktopSearchForm draft={draft} />
      <SearchSuggestions query={draft.value} onPick={draft.commit} />
    </div>
  )
}
