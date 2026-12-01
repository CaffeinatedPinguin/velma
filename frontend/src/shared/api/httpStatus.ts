/** The HTTP statuses the client branches on; the server owns the rest. */
export const HttpStatus = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_ERROR: 500,
} as const
export type HttpStatus = (typeof HttpStatus)[keyof typeof HttpStatus]
