// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const SCREENS_CSS = readFileSync(`${process.cwd()}/src/features/tasks/screens.module.css`, 'utf8')
const LISTS_CSS = readFileSync(`${process.cwd()}/src/features/tasks/tasks.module.css`, 'utf8')

function ruleOf(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`)
  if (start === -1) {
    throw new Error(`No CSS rule for ${selector}`)
  }
  const end = css.indexOf('}', start)
  return css.slice(start, end)
}

describe('the dragged row look', () => {
  it('lifts the dragged task row like the mockup', () => {
    const dragged = ruleOf(SCREENS_CSS, ".taskRow[data-dragging='true']")
    expect(dragged).toContain('background: var(--app-color-selected)')
    expect(dragged).toContain('box-shadow')
  })

  it('lifts a dragged task list row the same way', () => {
    const dragged = ruleOf(LISTS_CSS, '.row[data-dragging]')
    expect(dragged).toContain('background: var(--app-color-selected)')
    expect(dragged).toContain('box-shadow')
  })
})
