import { ApiException } from '../../shared/api'
import { ErrorCode } from '../../shared/api/generated/enums'
import type { ChangeMyPasswordRequest } from '../../shared/api/generated/types'

const MIN_PASSWORD_CHARACTERS = 15
const MAX_PASSWORD_UTF8_BYTES = 72

export const PASSWORD_AUTOCOMPLETE = { CURRENT: 'current-password', NEW: 'new-password' } as const
export const PASSWORD_FIELD_NAME = {
  CURRENT: 'currentPassword',
  NEW: 'newPassword',
  CONFIRMATION: 'confirmation',
} as const
export type PasswordFieldName = (typeof PASSWORD_FIELD_NAME)[keyof typeof PASSWORD_FIELD_NAME]
const VALIDATION_KEY = {
  TOO_SHORT: 'tooShort',
  TOO_LONG: 'tooLong',
  NO_MATCH: 'noMatch',
  MUST_DIFFER: 'mustDiffer',
} as const

type ValidationKey = (typeof VALIDATION_KEY)[keyof typeof VALIDATION_KEY]

function utf8Bytes(value: string): number {
  return new TextEncoder().encode(value).length
}

export function validationKey(
  current: string,
  next: string,
  confirmation: string,
): ValidationKey | null {
  if (Array.from(next).length < MIN_PASSWORD_CHARACTERS) {
    return VALIDATION_KEY.TOO_SHORT
  }

  if (utf8Bytes(next) > MAX_PASSWORD_UTF8_BYTES) {
    return VALIDATION_KEY.TOO_LONG
  }

  if (next !== confirmation) {
    return VALIDATION_KEY.NO_MATCH
  }

  if (next === current) {
    return VALIDATION_KEY.MUST_DIFFER
  }

  return null
}

export function serverErrorKey(error: unknown): string {
  const code = error instanceof ApiException ? error.code : ErrorCode.INTERNAL_ERROR

  if (code === ErrorCode.PASSWORD_MISMATCH) {
    return 'auth.passwordChange.currentMismatch'
  }

  if (code === ErrorCode.INVALID_PASSWORD) {
    return 'auth.passwordChange.invalidPassword'
  }

  if (code === ErrorCode.INVALID_CREDENTIALS) {
    return 'error.invalid_credentials'
  }

  return 'auth.passwordChange.failure'
}

interface SavePasswordActions {
  readonly mutate: (request: ChangeMyPasswordRequest) => Promise<void>
  readonly reset: () => void
  readonly complete: () => void
  readonly fail: (key: string) => void
}

export async function savePassword(
  request: ChangeMyPasswordRequest,
  actions: SavePasswordActions,
): Promise<void> {
  try {
    await actions.mutate(request)
    actions.complete()
  } catch (error) {
    actions.fail(serverErrorKey(error))
  } finally {
    actions.reset()
  }
}
