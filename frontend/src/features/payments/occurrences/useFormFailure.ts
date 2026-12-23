import { useState } from 'react'
import { FailureKind, failureOf } from './failures'
import type { Failure, ServerFieldErrors } from './failures'

export interface FormFailure {
  /** A conflict or a failed request; a failure with fields is shown under its fields. */
  readonly banner: Failure | null
  readonly serverErrors: ServerFieldErrors
  readonly record: (error: unknown) => Failure
  readonly clear: () => void
}

/** What the server said about the last send: fields to point at, or one banner. */
export function useFormFailure(): FormFailure {
  const [failure, setFailure] = useState<Failure | null>(null)
  const onFields = failure?.kind === FailureKind.FIELD

  return {
    banner: onFields ? null : failure,
    serverErrors: onFields ? failure.fields : {},
    record: (error) => {
      const next = failureOf(error)

      setFailure(next)

      return next
    },
    clear: () => {
      setFailure(null)
    },
  }
}
