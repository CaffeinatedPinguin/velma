import { createApiClient } from './client'

// Contract operation paths are absolute (`/api/v1/...`), so the shared client
// keeps an empty base URL and does not duplicate the API prefix. The dev server
// still proxies `VITE_API_BASE_PATH`, which stays in `shared/config`.
export const serverClient = createApiClient({ baseURL: '' })
