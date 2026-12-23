import { useState } from 'react'

export interface ShownFields {
  /** Whether the error of a field may be shown: the field was left or a save was tried. */
  readonly isShown: (field: string) => boolean
  readonly touch: (field: string) => void
  readonly showAll: () => void
}

export function useShownFields(): ShownFields {
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set())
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
