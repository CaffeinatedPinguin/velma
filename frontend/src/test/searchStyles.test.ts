// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const CSS = readFileSync(`${process.cwd()}/src/features/search/search.module.css`, 'utf8')
const PHONE_MEDIA = '@media (max-width: 47.99em)'

function phoneRules(): string {
  const start = CSS.indexOf(PHONE_MEDIA)

  return start === -1 ? '' : CSS.slice(start)
}

describe('search phone touch targets', () => {
  it('sets 44 px targets on the field, suggestions and scope chips', () => {
    const phone = phoneRules()

    for (const selector of ['.searchField', '.suggestion', '.scopeChip']) {
      const ruleStart = phone.indexOf(selector)

      expect(ruleStart, selector).toBeGreaterThanOrEqual(0)
      const rule = phone.slice(ruleStart, phone.indexOf('}', ruleStart))

      expect(rule).toContain('min-height: var(--app-size-control-touch)')
    }

    const chip = phone.slice(
      phone.indexOf('.scopeChip'),
      phone.indexOf('}', phone.indexOf('.scopeChip')),
    )

    expect(chip).toContain('min-width: var(--app-size-control-touch)')
  })
})

describe('search result preview styling', () => {
  it('clamps long previews to two lines', () => {
    expect(CSS).toContain('-webkit-line-clamp: 2')
  })
})
