import { useEffect, useRef } from 'react'

/**
 * The route's `?new=1` is the source of truth for an editor opened from the
 * navigation (round 5): entering the search opens it, and leaving the search
 * (Back or a plain `/lists`) closes it again. Explicit closes still go through
 * the editor's discard confirmation.
 */
export function useNewListFromSearch(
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
