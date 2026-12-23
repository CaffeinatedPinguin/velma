const SAFE_PROTOCOLS: readonly string[] = ['http:', 'https:']

/** The address when it is an absolute http or https one, else null: no other scheme becomes a link. */
export function safeProviderUrl(value: string | null | undefined): string | null {
  if (value === null || value === undefined || value.trim() === '') {
    return null
  }
  try {
    const url = new URL(value.trim())
    return SAFE_PROTOCOLS.includes(url.protocol) && url.host !== '' ? url.href : null
  } catch {
    return null
  }
}
