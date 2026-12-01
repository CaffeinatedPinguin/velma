import { z } from 'zod'

// Environment names and their validation live here, separate from the module
// that reads `import.meta.env`, so the same rules can be tested directly.
const serverPath = z.string().regex(/^\/(?!\/)/)

const envSchema = z.object({
  VITE_API_BASE_PATH: serverPath,
})

// Contract operation paths are absolute (`/api/v1/...`), so the shared API
// client must not add a base URL prefix of its own.
const apiOrigin = ''

interface AppConfig {
  readonly apiBaseUrl: string
  readonly apiOrigin: string
}

export function parseAppConfig(input: unknown): AppConfig {
  const result = envSchema.safeParse(input)
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ')
    throw new Error(`Invalid frontend configuration: ${details}`)
  }

  return Object.freeze({
    apiBaseUrl: result.data.VITE_API_BASE_PATH,
    apiOrigin,
  })
}
