const WEB_PROTOCOLS: ReadonlySet<string> = new Set(['http:', 'https:'])

/** The normal form of an absolute http or https address with a host, else null: no other scheme is a link. */
export function safeWebAddress(text: string | null | undefined): string | null {
  if (text === null || text === undefined || text === '') {
    return null
  }

  try {
    const url = new URL(text)

    return WEB_PROTOCOLS.has(url.protocol) && url.hostname !== '' ? url.href : null
  } catch {
    return null
  }
}

/** Whether the text is an absolute http or https address with a host. */
export function isWebAddress(text: string): boolean {
  return safeWebAddress(text) !== null
}
