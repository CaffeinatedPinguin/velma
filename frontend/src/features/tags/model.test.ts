import { describe, expect, it } from 'vitest'
import type { TagResponse } from '../../shared/api/generated/types'
import { TAG_HOME } from '../../test/tagsApi'
import { normalizeTagName, validateTagName } from './model'

const ASTRAL = '\u{1F600}'

describe('tag name validation', () => {
  it('counts code points at the 60/61 boundary, as the server does', () => {
    expect(validateTagName(ASTRAL.repeat(60), [])).toBeNull()
    expect(validateTagName(ASTRAL.repeat(61), [])).toBe('name_too_long')
    expect(validateTagName(`#${ASTRAL.repeat(60)}`, [])).toBeNull()
  })

  it('compares a catalog name once, without normalising the stored name again', () => {
    const stored: TagResponse = { ...TAG_HOME, name: ['#', 'abc'].join('') }

    expect(validateTagName('abc', [stored])).toBeNull()
    expect(validateTagName('Abc', [stored])).toBeNull()
  })

  it('reaches the stored form, so the server strips nothing more', () => {
    for (const draft of ['##praca', ' # #praca ', '##  praca']) {
      expect(normalizeTagName(draft)).toBe('praca')
      expect(normalizeTagName(normalizeTagName(draft))).toBe('praca')
    }
  })
})
