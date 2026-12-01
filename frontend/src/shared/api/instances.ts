import { appConfig } from '../config'
import { createApiClient } from './client'

// Contract operation paths are absolute (`/api/v1/...`), so the base URL comes
// from `appConfig.apiOrigin` and does not duplicate the API prefix.
export const serverClient = createApiClient({ baseURL: appConfig.apiOrigin })
