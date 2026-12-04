// Contract operation paths are absolute (`/api/v1/...`), so the shared API client
// must not add a base URL prefix of its own.
export const appConfig = Object.freeze({
  apiOrigin: '',
})
