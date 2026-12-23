import { RoutePath } from '../../shared/routing/paths'

const SCREEN_KEYS: Readonly<Record<string, string>> = {
  [RoutePath.TODAY]: 'shell.nav.today',
  [RoutePath.UPCOMING]: 'shell.nav.upcoming',
  [RoutePath.TAGS]: 'shell.nav.tags',
  [RoutePath.SETTINGS]: 'shell.nav.settings',
  [RoutePath.LISTS]: 'auth.screens.lists',
  [RoutePath.LISTS_INBOX]: 'auth.screens.inbox',
}

/**
 * The translation key that names the screen behind a return address, so the
 * login screen never shows a raw path. A list name is unknown without a session.
 */
export function screenNameKey(target: string): string | null {
  const [path = '', search = ''] = target.split('?')
  const known = SCREEN_KEYS[path]

  if (known !== undefined) {
    return known
  }

  if (!path.startsWith(`${RoutePath.LISTS}/`)) {
    return null
  }

  return search.includes('view=kanban') ? 'auth.screens.kanban' : 'auth.screens.list'
}
