// Contract operation paths are absolute (`/api/v1/...`), so the shared API client
// must not add a base URL prefix of its own.
export const appConfig = Object.freeze({
  apiOrigin: '',
})

/** The private session: how long it stays unlocked and how short its password may be. */
export const privateSessionConfig = Object.freeze({
  minutes: [5, 15, 30, 60] as const,
  defaultMinutes: 15,
  minPasswordLength: 12,
  /** The last part of the session in which the person is warned. */
  warningSeconds: 60,
})
