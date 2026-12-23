/** True when a nullable API value holds something. */
export function isSet<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined
}

/** True when a nullable text has visible characters. */
export function hasText(value: string | null | undefined): value is string {
  return isSet(value) && value.trim() !== ''
}
