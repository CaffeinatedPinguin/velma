import { QueryClientProvider } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { act, cleanup, renderHook } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createQueryClient } from '../../app/queryClient'
import { useBusinessDate } from './useBusinessDate'

const TOKYO = 'Asia/Tokyo'
const LOS_ANGELES = 'America/Los_Angeles'
const SANTIAGO = 'America/Santiago'
const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS

// Only the clock and the timers are faked, so TanStack Query still uses the real
// microtask queue while the refetch interval runs on the test clock.
function useControlledClock(now: string): void {
  vi.useFakeTimers({
    toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  })
  vi.setSystemTime(new Date(now))
}

function wrapperFor(queryClient: QueryClient) {
  return ({ children }: { readonly children: ReactNode }): ReactElement => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

// The production factory, so the application default `refetchOnWindowFocus:
// false` and `retry: false` are the real ones; the hook must win over them.
function renderBusinessDate(timeZone: string, queryClient: QueryClient = createQueryClient()) {
  return renderHook(() => useBusinessDate(timeZone), {
    wrapper: wrapperFor(queryClient),
  })
}

async function flushUpdates(): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1_000)
  })
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useBusinessDate clock', () => {
  it('changes the date at local midnight in the person zone', async () => {
    useControlledClock('2026-06-10T14:59:00Z')
    const { result } = renderBusinessDate(TOKYO)

    expect(result.current).toBe('2026-06-10')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(MINUTE_MS + 1_000)
    })

    expect(result.current).toBe('2026-06-11')
  })

  it('changes the date at each of two consecutive midnights', async () => {
    useControlledClock('2026-06-10T00:00:00Z')
    const { result } = renderBusinessDate(TOKYO)

    expect(result.current).toBe('2026-06-10')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15 * HOUR_MS + 1_000)
    })
    expect(result.current).toBe('2026-06-11')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(24 * HOUR_MS)
    })
    expect(result.current).toBe('2026-06-12')
  })
})

describe('useBusinessDate focus', () => {
  it('refetches on focus after a clock jump, although the cached date is fresh', async () => {
    useControlledClock('2026-06-10T14:00:00Z')
    const { result } = renderBusinessDate(TOKYO)

    expect(result.current).toBe('2026-06-10')

    // Let the first fetch settle, so the focus refetch does not join it.
    await flushUpdates()

    // A suspended laptop: the wall clock jumps a day while no timer fires. The
    // library listens for the visibility event of the tab and refetches on focus.
    vi.setSystemTime(new Date('2026-06-11T14:00:00Z'))
    act(() => {
      window.dispatchEvent(new Event('visibilitychange'))
    })
    await flushUpdates()

    expect(result.current).toBe('2026-06-11')
  })
})

describe('useBusinessDate cache', () => {
  it('does not show a cached yesterday when remounted past midnight', async () => {
    useControlledClock('2026-06-10T14:59:00Z')
    const queryClient = createQueryClient()
    const first = renderBusinessDate(TOKYO, queryClient)

    expect(first.result.current).toBe('2026-06-10')
    // Let the first fetch settle, so the remount starts from cached data.
    await flushUpdates()
    first.unmount()

    vi.setSystemTime(new Date('2026-06-10T15:01:00Z'))
    const second = renderBusinessDate(TOKYO, queryClient)

    await flushUpdates()

    expect(second.result.current).toBe('2026-06-11')
  })
})

describe('useBusinessDate zone cache', () => {
  it('does not show a cached yesterday when returning to a zone', async () => {
    useControlledClock('2026-06-10T14:59:00Z')
    const queryClient = createQueryClient()
    const { result, rerender } = renderHook(
      ({ timeZone }: { readonly timeZone: string }) => useBusinessDate(timeZone),
      {
        initialProps: { timeZone: TOKYO },
        wrapper: wrapperFor(queryClient),
      },
    )

    expect(result.current).toBe('2026-06-10')

    rerender({ timeZone: LOS_ANGELES })
    await flushUpdates()
    expect(result.current).toBe('2026-06-10')

    vi.setSystemTime(new Date('2026-06-10T15:01:00Z'))
    rerender({ timeZone: TOKYO })
    await flushUpdates()

    expect(result.current).toBe('2026-06-11')
  })
})

describe('useBusinessDate zone', () => {
  it('takes the zone from its argument and switches date on a zone change', () => {
    useControlledClock('2026-06-10T20:00:00Z')
    const { result, rerender } = renderHook(
      ({ timeZone }: { readonly timeZone: string }) => useBusinessDate(timeZone),
      {
        initialProps: { timeZone: TOKYO },
        wrapper: wrapperFor(createQueryClient()),
      },
    )

    expect(result.current).toBe('2026-06-11')

    rerender({ timeZone: LOS_ANGELES })

    expect(result.current).toBe('2026-06-10')
  })

  it('crosses a midnight that falls into the DST gap', async () => {
    // 23:30 on 2026-09-05 in Santiago; the next day starts at 01:00, so 30 minutes later.
    useControlledClock('2026-09-06T03:30:00Z')
    const { result } = renderBusinessDate(SANTIAGO)

    expect(result.current).toBe('2026-09-05')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(31 * MINUTE_MS)
    })

    expect(result.current).toBe('2026-09-06')
  })
})
