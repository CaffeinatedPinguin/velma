// A short "browser · system" name for the session list. It is display only; an
// agent it does not recognise stays as the server sent it.
const BROWSERS: readonly (readonly [RegExp, string])[] = [
  [/Edg(?:e|A|iOS)?\//, 'Edge'],
  [/OPR\//, 'Opera'],
  [/(?:Firefox|FxiOS)\//, 'Firefox'],
  [/(?:Chrome|CriOS)\//, 'Chrome'],
  [/Version\/.*Safari\//, 'Safari'],
]

const SYSTEMS: readonly (readonly [RegExp, string])[] = [
  [/Android/, 'Android'],
  [/iPhone|iPad|iPod/, 'iOS'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/Linux/, 'Linux'],
]

const PHONE_AGENT = /Android|iPhone|iPad|iPod|Mobile/

function firstMatch(
  rules: readonly (readonly [RegExp, string])[],
  userAgent: string,
): string | undefined {
  return rules.find(([pattern]) => pattern.test(userAgent))?.[1]
}

export function describeAgent(userAgent: string): string {
  const browser = firstMatch(BROWSERS, userAgent)
  const system = firstMatch(SYSTEMS, userAgent)

  return browser === undefined || system === undefined ? userAgent : `${browser} · ${system}`
}

export function isPhoneAgent(userAgent: string): boolean {
  return PHONE_AGENT.test(userAgent)
}
