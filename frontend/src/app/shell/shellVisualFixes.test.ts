// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const CSS = readFileSync(`${process.cwd()}/src/app/shell/shell.module.css`, 'utf8')

function hasRule(selector: string, declaration: string): boolean {
  return new RegExp(`${selector}\\s*\\{[^}]*${declaration}`).test(CSS)
}

describe('the quick-add sheet header', () => {
  it('is a whole touch-tall drag zone, not only the grip', () => {
    expect(hasRule('\\.quickAddTitle', 'min-height: var\\(--app-size-control-touch\\)')).toBe(true)
    expect(hasRule('\\.quickAddTitle', 'touch-action: none')).toBe(true)
    expect(hasRule('\\.grabHandle', 'touch-action')).toBe(false)
  })
})

describe('the phone bottom bar', () => {
  it('lets the two nav cells grow and keeps the add control out of that growth', () => {
    expect(hasRule('\\.navItem,\\s*\\.navButton', 'flex: 1')).toBe(true)
    expect(hasRule('\\.addButton', 'flex: none')).toBe(true)
  })
})
