import { darkTokens } from './dark'
import { lightTokens } from './light'
import { sharedTokens } from './shared'
import type { SchemeTokens } from './types'

/** The application tokens: one geometry, two colour schemes. */
export const appTokens: SchemeTokens = {
  shared: sharedTokens,
  light: lightTokens,
  dark: darkTokens,
}
