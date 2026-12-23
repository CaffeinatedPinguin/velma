import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useEffect, useRef } from 'react'
import { TagsScreen } from '../features/tags'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'

function TagsPage(): ReactElement {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const heading = hostRef.current?.querySelector('h1')

    if (heading !== null && heading !== undefined) {
      heading.setAttribute('tabindex', '-1')
      heading.focus()
    }
  }, [])

  return (
    <div ref={hostRef}>
      <TagsScreen />
    </div>
  )
}

export const tagsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.TAGS,
  component: TagsPage,
})
