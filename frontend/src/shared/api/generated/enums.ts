// This file is generated, do not edit.
// Source: api/openapi/public.json

export const ErrorCode = {
  BAD_REQUEST: 'bad_request',
  FILE_NAME_INVALID: 'file_name_invalid',
  FILE_TOO_LARGE: 'file_too_large',
  FILE_TYPE_NOT_ALLOWED: 'file_type_not_allowed',
  FORBIDDEN: 'forbidden',
  INTERNAL_ERROR: 'internal_error',
  INVALID_BODY: 'invalid_body',
  INVALID_CREDENTIALS: 'invalid_credentials',
  INVALID_LANGUAGE: 'invalid_language',
  INVALID_SORT: 'invalid_sort',
  INVALID_TIME_ZONE: 'invalid_time_zone',
  METHOD_NOT_ALLOWED: 'method_not_allowed',
  NOT_ACCEPTABLE: 'not_acceptable',
  NOT_FOUND: 'not_found',
  PAYLOAD_TOO_LARGE: 'payload_too_large',
  TOO_MANY_REQUESTS: 'too_many_requests',
  UNAUTHENTICATED: 'unauthenticated',
  UNKNOWN_FIELD: 'unknown_field',
  UNSUPPORTED_MEDIA_TYPE: 'unsupported_media_type',
  VALID_LANGUAGE: 'valid_language',
  VALID_TIME_ZONE: 'valid_time_zone',
  VALIDATION_FAILED: 'validation_failed',
} as const

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode]

export const Language = {
  EN: 'EN',
  PL: 'PL',
} as const

export type Language = (typeof Language)[keyof typeof Language]
