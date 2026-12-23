import { useRef, useState } from 'react'

export interface Submit {
  readonly pending: boolean
  readonly failed: boolean
  readonly run: (task: () => Promise<void>) => void
}

/**
 * Runs one submit at a time. Deliberately not a mutation: the mutation cache
 * would keep the password among its variables.
 */
export function useSubmit(onDone: () => void): Submit {
  const inFlight = useRef(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const settle = (ok: boolean): void => {
    inFlight.current = false
    setPending(false)
    setFailed(!ok)

    if (ok) {
      onDone()
    }
  }

  return {
    pending,
    failed,
    run: (task) => {
      if (inFlight.current) {
        return
      }

      inFlight.current = true
      setPending(true)
      setFailed(false)
      task().then(
        () => {
          settle(true)
        },
        () => {
          settle(false)
        },
      )
    },
  }
}
