import { describe, expect, it } from 'vitest'
import { businessDateIn, refetchIntervalForBusinessDate } from './businessDate'

const SECOND_MS = 1_000
const MINUTE_MS = 60 * SECOND_MS
const HOUR_MS = 60 * MINUTE_MS

const WARSAW = 'Europe/Warsaw'
const SANTIAGO = 'America/Santiago'

describe('businessDateIn', () => {
  it('returns the calendar date of the zone, not the date of the process', () => {
    const instant = Date.parse('2026-06-10T20:30:00Z')

    expect(businessDateIn('Asia/Tokyo', instant)).toBe('2026-06-11')
    expect(businessDateIn('America/Los_Angeles', instant)).toBe('2026-06-10')
    expect(businessDateIn('UTC', instant)).toBe('2026-06-10')
  })

  it('rolls over exactly at local midnight of the zone', () => {
    // Tokyo is UTC+9 all year, so its midnight is 15:00Z.
    expect(businessDateIn('Asia/Tokyo', Date.parse('2026-06-10T14:59:59Z'))).toBe('2026-06-10')
    expect(businessDateIn('Asia/Tokyo', Date.parse('2026-06-10T15:00:00Z'))).toBe('2026-06-11')
  })

  it('starts the day at the first existing instant when midnight falls into the DST gap', () => {
    // Chile moves the clock from 00:00 to 01:00 on 2026-09-06, so that day starts at 04:00Z.
    expect(businessDateIn(SANTIAGO, Date.parse('2026-09-06T03:59:59Z'))).toBe('2026-09-05')
    expect(businessDateIn(SANTIAGO, Date.parse('2026-09-06T04:00:00Z'))).toBe('2026-09-06')
  })
})

describe('refetchIntervalForBusinessDate', () => {
  it('returns the exact time left in the last minute of the day', () => {
    const halfMinuteBeforeMidnight = Date.parse('2026-06-10T14:59:30Z')

    expect(refetchIntervalForBusinessDate('Asia/Tokyo', halfMinuteBeforeMidnight)).toBe(
      30 * SECOND_MS,
    )
  })

  it('never returns a zero or negative interval within the last second of the day', () => {
    expect(
      refetchIntervalForBusinessDate('Asia/Tokyo', Date.parse('2026-06-10T14:59:59.500Z')),
    ).toBe(SECOND_MS)
    expect(refetchIntervalForBusinessDate('UTC', Date.parse('2026-06-11T00:00:00Z'))).toBe(
      24 * HOUR_MS,
    )
  })
})

describe('refetchIntervalForBusinessDate across daylight saving time', () => {
  it('handles the 23-hour day when Warsaw starts daylight saving time', () => {
    // 2026-03-29 00:00 CET + 23 hours is 2026-03-30 00:00 CEST.
    expect(refetchIntervalForBusinessDate(WARSAW, Date.parse('2026-03-28T23:00:00Z'))).toBe(
      23 * HOUR_MS,
    )
  })

  it('handles the 25-hour day when Warsaw ends daylight saving time', () => {
    // 2026-10-25 00:00 CEST + 25 hours is 2026-10-26 00:00 CET.
    expect(refetchIntervalForBusinessDate(WARSAW, Date.parse('2026-10-24T22:00:00Z'))).toBe(
      25 * HOUR_MS,
    )
  })

  it('handles a local midnight that falls into the DST gap', () => {
    // Santiago 2026-09-06 starts at 01:00 -03 (04:00Z), not at the skipped 00:00.
    expect(refetchIntervalForBusinessDate(SANTIAGO, Date.parse('2026-09-06T03:00:00Z'))).toBe(
      HOUR_MS,
    )
    expect(refetchIntervalForBusinessDate(SANTIAGO, Date.parse('2026-09-06T03:59:00Z'))).toBe(
      MINUTE_MS,
    )
  })

  it('ignores a DST gap at midnight in the host zone', () => {
    // A host in America/Santiago has a gap at midnight on 2026-09-06 while the
    // person is in Warsaw; the interval must still end at Warsaw midnight.
    // With startOf() this returned 25 hours when the host was Santiago.
    expect(refetchIntervalForBusinessDate(WARSAW, Date.parse('2026-09-04T22:00:00Z'))).toBe(
      24 * HOUR_MS,
    )
  })
})
