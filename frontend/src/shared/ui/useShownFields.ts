import { useState } from 'react'

export interface ShownFields<Field extends string = string> {
  /** Whether the client error of a field may be shown: the field was left or a save was tried. */
  readonly isShown: (field: Field) => boolean
  readonly touch: (field: Field) => void
  /** A save was tried: every failing rule shows. */
  readonly showAll: () => void
}

/** Which form fields may show their errors yet; shared by every form that validates on leave. */
export function useShownFields<Field extends string = string>(): ShownFields<Field> {
  const [touched, setTouched] = useState<ReadonlySet<Field>>(new Set())
  const [attempted, setAttempted] = useState(false)

  return {
    isShown: (field) => attempted || touched.has(field),
    touch: (field) => {
      setTouched((current) => new Set(current).add(field))
    },
    showAll: () => {
      setAttempted(true)
    },
  }
}
