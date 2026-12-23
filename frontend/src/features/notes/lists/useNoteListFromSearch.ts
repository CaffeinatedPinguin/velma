import { useEffect, useRef } from 'react'

/**
 * The route's `?new=1` is the source of truth for an editor opened from the
 * navigation: entering the search opens it, leaving it closes it again.
 */
export function useNoteListFromSearch(
  requested: boolean,
  open: () => void,
  close: () => void,
): void {
  const previous = useRef(false)

  useEffect(() => {
    if (requested === previous.current) {
      return
    }

    previous.current = requested
    if (requested) {
      open()

      return
    }

    close()
  }, [requested, open, close])
}
