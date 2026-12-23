import { useInterval } from '@mantine/hooks'
import { useEffect, useState } from 'react'
import type { VaultSession } from '../session'

export const TICK_MS = 1000
const SECONDS_PER_MINUTE = 60
const SECONDS_DIGITS = 2

/** The whole seconds left, re-read every second; a sleeping tab catches up at once. */
export function useRemaining(session: VaultSession | null): number {
  const [now, setNow] = useState(() => Date.now())
  const { start, stop } = useInterval(() => {
    setNow(Date.now())
  }, TICK_MS)
  const active = session !== null

  useEffect(() => {
    if (!active) {
      return undefined
    }

    start()

    return stop
  }, [active, start, stop])

  return session === null ? 0 : Math.max(0, Math.ceil((session.expiresAt - now) / TICK_MS))
}

export function formatRemaining(seconds: number): string {
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE)
  const rest = String(seconds % SECONDS_PER_MINUTE).padStart(SECONDS_DIGITS, '0')

  return `${String(minutes)}:${rest}`
}
