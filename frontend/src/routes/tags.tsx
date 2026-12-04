import { createRoute } from '@tanstack/react-router'
import { TagsScreen } from '../features/tags'
import { RoutePath } from '../shared/routing/paths'
import { appLayoutRoute } from './app'

export const tagsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: RoutePath.TAGS,
  component: TagsScreen,
})
