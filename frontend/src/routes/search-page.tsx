import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { SearchScreen, scopeFromPageSearch, SEARCH_ROUTE_PATH } from '../features/search'
import { appLayoutRoute } from './app'
import { searchPageSearchSchema } from './search'

function SearchPage(): ReactElement {
  const search = searchPageRoute.useSearch()
  return <SearchScreen query={search.q ?? ''} scope={scopeFromPageSearch(search)} />
}

export const searchPageRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: SEARCH_ROUTE_PATH,
  validateSearch: (search: Record<string, unknown>) => searchPageSearchSchema.parse(search),
  component: SearchPage,
})
