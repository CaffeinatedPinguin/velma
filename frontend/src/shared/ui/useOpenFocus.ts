import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/** An opened inspector takes the focus, unless something inside it already has it. */
export function useOpenFocus(): RefObject<HTMLElement | null> {
  const section = useRef<HTMLElement>(null)

  useEffect(() => {
    if (section.current?.contains(document.activeElement) === false) {
      section.current.focus()
    }
  }, [])

  return section
}
