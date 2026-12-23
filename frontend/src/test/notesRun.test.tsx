import { describe, expect, it } from 'vitest'
import { codePointLength, utf16Offset, validateNoteDraft } from '../features/notes/model'

describe('note draft rules', () => {
  it('treats blank content as invalid and counts code points', () => {
    expect(validateNoteDraft({ title: '', content: '   ', tagIds: [] }).content).toBe(
      'content_required',
    )
    expect(codePointLength('😀a')).toBe(2)
    expect(utf16Offset('😀a', 1)).toBe(2)
  })

  it('caps title and tag count', () => {
    const tags = Array.from({ length: 21 }, (_value, index) => `tag-${String(index)}`)
    const errors = validateNoteDraft({ title: 'x'.repeat(181), content: 'ok', tagIds: tags })

    expect(errors.title).toBe('title_too_long')
    expect(errors.tags).toBe('tags_too_many')
  })
})
