// The routes the router owns, kept in one place so a redirect target and a
// route definition cannot drift apart.
export const RoutePath = {
  HOME: '/',
  LOGIN: '/login',
  LOGGED_OUT: '/logged-out',
  SESSIONS: '/settings/sessions',
  PROFILE: '/settings/profile',
} as const

export type RoutePath = (typeof RoutePath)[keyof typeof RoutePath]
