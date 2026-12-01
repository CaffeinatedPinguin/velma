import { toApiException } from './apiException'
import type { ApiException } from './apiException'

export type FieldErrorMessages = Record<string, string>

// The part of a form the shared error mapping needs. Mantine's form fits it.
export interface ApiExceptionForm {
  setErrors: (errors: FieldErrorMessages) => void
  getValues: () => object
}

// A JSON Pointer from the contract (`/slug`, `/a/b`, `/a~1b`) becomes the form
// path Mantine expects (`slug`, `a.b`, `a/b`); RFC 6901 escapes come first.
export function pointerToFormPath(pointer: string): string {
  return pointer
    .replace(/^\//, '')
    .split('/')
    .map((segment) => segment.replaceAll('~1', '/').replaceAll('~0', '~'))
    .join('.')
}

// Maps every `errors[].pointer` to the form path Mantine understands and keeps
// the server's stable code as the message until the screens translate it.
export function apiFieldErrors(error: unknown): FieldErrorMessages {
  const apiException = toApiException(error)
  const fieldErrors: FieldErrorMessages = {}
  for (const fieldError of apiException.errors) {
    fieldErrors[pointerToFormPath(fieldError.pointer)] = fieldError.code
  }
  return fieldErrors
}

// Shows a server error on the form: `errors[]` goes to the fields it points at
// and the function returns null, because the fields carry the whole message.
// A pointer to no form field must not swallow the error, so the exception comes
// back and the caller shows its top-level code.
export function applyApiException(form: ApiExceptionForm, error: unknown): ApiException | null {
  const apiException = toApiException(error)
  const formPaths = new Set(Object.keys(form.getValues()))
  const fieldErrors: FieldErrorMessages = {}
  for (const [path, code] of Object.entries(apiFieldErrors(apiException))) {
    if (formPaths.has(path)) {
      fieldErrors[path] = code
    }
  }
  if (Object.keys(fieldErrors).length === 0) {
    return apiException
  }
  form.setErrors(fieldErrors)
  return null
}
