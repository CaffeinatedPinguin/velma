import { useInterval } from '@mantine/hooks'
import { useEffect, useState } from 'react'

const TICK_MS = 1000

export interface RetryCountdown {
  readonly secondsLeft: number
  readonly startFrom: (seconds: number) => void
}

/** Counts the server's `Retry-After` down to zero. */
export function useRetryCountdown(): RetryCountdown {
  const [secondsLeft, setSecondsLeft] = useState(0)
  const { start, stop } = useInterval(() => {
    setSecondsLeft((left) => Math.max(left - 1, 0))
  }, TICK_MS)
  const waiting = secondsLeft > 0

  useEffect(() => {
    if (!waiting) {
      return
    }

    start()

    return stop
  }, [waiting, start, stop])

  return { secondsLeft, startFrom: setSecondsLeft }
}
