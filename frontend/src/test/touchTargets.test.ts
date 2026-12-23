// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const BASE_CSS = readFileSync(`${process.cwd()}/src/shared/theme/base.css`, 'utf8')
const SHARED_TOKENS = readFileSync(`${process.cwd()}/src/shared/theme/tokens/shared.ts`, 'utf8')
const TOUCH_QUERY = '@media (max-width: 47.99em), (pointer: coarse) {'

// The component tests compare against the variable name, so the rule that
// gives the variable its 44 px is checked here.
describe('the 44 px touch target', () => {
  it('is set on the phone and for a coarse pointer', () => {
    const start = BASE_CSS.indexOf(TOUCH_QUERY)

    expect(start).toBeGreaterThanOrEqual(0)
    const rule = BASE_CSS.slice(start, BASE_CSS.indexOf('}', start))

    expect(rule).toContain('--app-size-hit-min: var(--app-size-control-touch);')
    expect(SHARED_TOKENS).toContain("'--app-size-control-touch': rem(44)")
  })
})
