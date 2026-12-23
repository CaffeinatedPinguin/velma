import { describe, expect, it } from 'vitest'
import {
  draftFromSettings,
  invalidRules,
  isDaysValid,
  isSettingsDirty,
  toSettingsRequest,
} from './model'

const STORED = {
  dueSoon: { enabled: true, days: 3 },
  missingInvoice: { enabled: false, days: 7 },
  serviceEnd: { enabled: false, days: 14 },
  cardExpiry: { enabled: false, days: 14 },
}

describe('the days of a reminder', () => {
  it('accept 0 to 365 and nothing else', () => {
    for (const valid of ['0', '1', '365', ' 12 ']) {
      expect(isDaysValid(valid)).toBe(true)
    }

    for (const invalid of ['', '-1', '366', '1.5', 'a', '1000']) {
      expect(isDaysValid(invalid)).toBe(false)
    }
  })
})

describe('the settings draft', () => {
  it('is clean as loaded and dirty after a switch or a count changes', () => {
    const base = draftFromSettings(STORED)

    expect(isSettingsDirty(base, base)).toBe(false)
    expect(isSettingsDirty({ ...base, dueSoon: { enabled: false, days: '3' } }, base)).toBe(true)
    expect(isSettingsDirty({ ...base, dueSoon: { enabled: true, days: '4' } }, base)).toBe(true)
  })

  it('checks the count of an enabled kind only', () => {
    const base = draftFromSettings(STORED)
    const broken = { ...base, missingInvoice: { enabled: false, days: '999' } }

    expect(invalidRules(broken).size).toBe(0)
    expect(invalidRules({ ...broken, missingInvoice: { enabled: true, days: '999' } })).toEqual(
      new Set(['missingInvoice']),
    )
  })

  it('sends numbers, and the stored count for an off kind with an unusable one', () => {
    const base = draftFromSettings(STORED)
    const draft = {
      ...base,
      dueSoon: { enabled: true, days: '0' },
      missingInvoice: { enabled: false, days: '999' },
    }

    expect(toSettingsRequest(draft, base)).toEqual({
      ...STORED,
      dueSoon: { enabled: true, days: 0 },
    })
  })
})
