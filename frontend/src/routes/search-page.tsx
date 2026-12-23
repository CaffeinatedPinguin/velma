import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useMe } from '../features/auth'
import { SearchScreen, scopeFromPageSearch, SEARCH_ROUTE_PATH } from '../features/search'
import { appLayoutRoute } from './app'
import { searchPageSearchSchema } from './search'

function SearchPage(): ReactElement | null {
  const search = searchPageRoute.useSearch()
  const me = useMe()

  if (me.data === undefined) {
    return null
  }

  return (
    <SearchScreen
      query={search.q ?? ''}
      scope={scopeFromPageSearch(search)}
      timeZone={me.data.timeZone}
    />
  )
}

export const searchPageRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: SEARCH_ROUTE_PATH,
  validateSearch: (search: Record<string, unknown>) => searchPageSearchSchema.parse(search),
  component: SearchPage,
})
