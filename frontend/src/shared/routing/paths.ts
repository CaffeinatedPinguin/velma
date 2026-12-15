// The routes the router owns, kept in one place so a redirect target and a
// route definition cannot drift apart.
export const RoutePath = {
  HOME: '/',
  LOGIN: '/login',
  CHANGE_PASSWORD: '/change-password',
  LOGGED_OUT: '/logged-out',
  TODAY: '/today',
  TASK_DETAIL: '/tasks/$taskId',
  UPCOMING: '/upcoming',
  TAGS: '/tags',
  SETTINGS: '/settings',
  LISTS: '/lists',
  LISTS_INBOX: '/lists/inbox',
  LIST_DETAIL: '/lists/$listId',
} as const

export type RoutePath = (typeof RoutePath)[keyof typeof RoutePath]

/** The href of one list; the sidebar compares it with the current pathname. */
export function taskListPath(listId: string): string {
  return `${RoutePath.LISTS}/${encodeURIComponent(listId)}`
}
