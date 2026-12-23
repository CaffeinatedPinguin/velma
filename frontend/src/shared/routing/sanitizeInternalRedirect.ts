export const SAFE_REDIRECT = '/'
export const DOUBLE_SLASH = '//'

const FORWARD_SLASH = '/'
const BACKSLASH = '\\'
const SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/
const FIRST_CONTROL_CODE = 0
const LAST_C0_CONTROL_CODE = 31
const DELETE_CODE = 127
const LAST_C1_CONTROL_CODE = 159

function hasControlCharacter(value: string): boolean {
  return Array.from(value).some((character) => {
    const code = character.codePointAt(FIRST_CONTROL_CODE) ?? FIRST_CONTROL_CODE

    return code <= LAST_C0_CONTROL_CODE || (code >= DELETE_CODE && code <= LAST_C1_CONTROL_CODE)
  })
}

// Only a relative path of this origin may be used as a post-login target; the
// server applies the same rule (ADR 0005).
export function sanitizeInternalRedirect(value: string | null | undefined): string {
  if (typeof value !== 'string') {
    return SAFE_REDIRECT
  }

  if (!value.startsWith(FORWARD_SLASH)) {
    return SAFE_REDIRECT
  }

  if (value.includes(DOUBLE_SLASH)) {
    return SAFE_REDIRECT
  }

  if (value.includes(BACKSLASH)) {
    return SAFE_REDIRECT
  }

  if (SCHEME.test(value)) {
    return SAFE_REDIRECT
  }

  if (hasControlCharacter(value)) {
    return SAFE_REDIRECT
  }

  return value
}
