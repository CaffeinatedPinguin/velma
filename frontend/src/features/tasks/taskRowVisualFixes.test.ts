// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const CSS = readFileSync(`${process.cwd()}/src/features/tasks/screens.module.css`, 'utf8')
const PHONE_CSS = CSS.slice(CSS.indexOf('@media (max-width: 47.99em)'))

function ruleOf(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`)
  if (start === -1) {
    throw new Error(`No CSS rule for ${selector}`)
  }
  const end = css.indexOf('}', start)
  return css.slice(start, end)
}

describe('a long tag in a row', () => {
  it('shrinks and truncates instead of leaving the row', () => {
    const tag = ruleOf(CSS, '.taskTag')
    expect(tag).toContain('min-width: 0')
    expect(tag).toContain('overflow: hidden')
    expect(tag).toContain('text-overflow: ellipsis')
    expect(tag).toContain('white-space: nowrap')
    expect(tag).not.toContain('flex: none')
  })

  it('keeps the deadline on the same line on the phone', () => {
    expect(ruleOf(PHONE_CSS, '.taskMeta')).toContain('flex-wrap: nowrap')
    const due = ruleOf(CSS, '.taskDue')
    expect(due).toContain('white-space: nowrap')
    expect(due).toContain('flex: none')
  })
})

describe('the count in a section header', () => {
  it('never breaks over two lines', () => {
    expect(ruleOf(CSS, '.completedCount')).toContain('white-space: nowrap')
  })
})
