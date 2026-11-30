import { parseAppConfig } from './schema'

export type { AppConfig } from './schema'

// The only module that reads Vite environment variables. Everything else
// imports this frozen object, so the address is configured in one place and a
// missing or invalid value stops the application at start-up.
export const appConfig = parseAppConfig(import.meta.env)
