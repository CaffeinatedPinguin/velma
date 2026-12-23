import { TAG_REQUEST_NAME_MAX_LENGTH } from '../../shared/api/generated/limits'
import type { TagResponse } from '../../shared/api/generated/types'
import { TagColor } from '../../shared/api/generated/enums'

/** The API page size cap; the catalog loads every page. */
export const TAG_PAGE_SIZE = 100

/** The same mobile breakpoint the application shell uses (ADR 0008). */
export { MOBILE_QUERY } from '../../shared/ui/tokens'

/** The palette choice that means "no colour"; the API sends null instead. */
export const TAG_NO_COLOR = 'NONE'

export type TagColorChoice = TagColor | typeof TAG_NO_COLOR

/** Palette order from the accepted mockup: red, orange, indigo, green, teal, blue, violet, pink. */
export const TAG_COLORS: readonly TagColor[] = [
  TagColor.RED,
  TagColor.ORANGE,
  TagColor.INDIGO,
  TagColor.GREEN,
  TagColor.TEAL,
  TagColor.BLUE,
  TagColor.VIOLET,
  TagColor.PINK,
]

const TAG_COLOR_TOKENS: Record<TagColor, `--${string}`> = {
  [TagColor.INDIGO]: '--app-color-tag-indigo',
  [TagColor.BLUE]: '--app-color-tag-blue',
  [TagColor.GREEN]: '--app-color-tag-green',
  [TagColor.ORANGE]: '--app-color-tag-orange',
  [TagColor.RED]: '--app-color-tag-red',
  [TagColor.TEAL]: '--app-color-tag-teal',
  [TagColor.VIOLET]: '--app-color-tag-violet',
  [TagColor.PINK]: '--app-color-tag-pink',
}

export function tagColorToken(color: TagColor): string {
  return `var(${TAG_COLOR_TOKENS[color]})`
}

/**
 * The stored form of a name: the server trims the edges and drops one leading
 * `#`, so this repeats both until that pass changes nothing (product-features.md,
 * section 3 keeps the `#` out of a name). Validation and the request body use
 * this one value, so the server's own normalisation cannot turn a name the form
 * accepted into another one.
 */
export function normalizeTagName(name: string): string {
  let value = name.trim()

  while (value.startsWith('#')) {
    value = value.slice(1).trim()
  }

  return value
}

/** Returns the translation key of the first name rule that fails, or null. */
export function validateTagName(
  name: string,
  tags: readonly TagResponse[],
  excludeId?: string,
): string | null {
  const normalized = normalizeTagName(name)
  // The server counts code points, not UTF-16 units (TagNames.isValid), so an
  // astral character at the limit is one character, as it is there.
  const length = Array.from(normalized).length

  if (length === 0) {
    return 'name_required'
  }

  if (length > TAG_REQUEST_NAME_MAX_LENGTH) {
    return 'name_too_long'
  }

  // Catalog names are stored already normalised; compare them as they are so a
  // stored `#abc` does not block creating `abc`.
  const key = normalized.toLowerCase()
  const duplicate = tags.some(
    (tag) => tag.id !== excludeId && tag.name.trim().toLowerCase() === key,
  )

  return duplicate ? 'tag_name_taken' : null
}

export interface TagRowActions {
  readonly onRename: (tag: TagResponse) => void
  readonly onDelete: (tag: TagResponse) => void
}

export interface TagFormValues {
  readonly name: string
  readonly color: TagColor | null
}

export const TagsStatus = {
  LOADING: 'loading',
  ERROR: 'error',
  READY: 'ready',
} as const

export type TagsStatus = (typeof TagsStatus)[keyof typeof TagsStatus]
