// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const MODULE_CSS = readFileSync(
  `${process.cwd()}/src/features/tasks/taskEditor/taskEditor.module.css`,
  'utf8',
)

function ruleOf(selector: string): string {
  const start = MODULE_CSS.indexOf(`${selector} {`)
  if (start === -1) {
    throw new Error(`No CSS rule for ${selector}`)
  }
  const end = MODULE_CSS.indexOf('}', start)
  return MODULE_CSS.slice(start, end)
}

describe('the editor layout contract', () => {
  it('grows the textarea wrapper Mantine puts between the root and the field', () => {
    const wrapper = ruleOf('.descriptionInput :global(.mantine-Textarea-wrapper)')
    expect(wrapper).toContain('display: flex')
    expect(wrapper).toContain('flex: 1 1 auto')
    expect(ruleOf('.descriptionInput textarea')).toContain('overflow-y: auto')
  })

  it('wraps the property bar and caps the long names instead of squeezing them', () => {
    expect(ruleOf('.propertyBar')).toContain('flex-wrap: wrap')
    expect(ruleOf('.propertyButton')).toContain('flex: 0 0 auto')
    expect(MODULE_CSS).toContain(".propertyButton[data-property='list'] .propertyText")
    expect(MODULE_CSS).toContain('max-width: 5rem')
  })
})
