// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function css(path: string): string {
  return readFileSync(`${process.cwd()}/src/${path}`, 'utf8')
}

const TABLE = css('shared/ui/dataTable.module.css')
const TABS = css('shared/ui/inspectorTabs.module.css')

describe('the shared table styles', () => {
  it('hides the extra columns in a narrow container, not in a narrow window', () => {
    expect(TABLE).toContain('container-type: inline-size')
    const start = TABLE.indexOf('@container (max-width: 47.5rem)')

    expect(start).toBeGreaterThanOrEqual(0)
    const block = TABLE.slice(start, TABLE.indexOf('@media', start))

    expect(block).toContain("[data-extra='true']")
    expect(block).toContain('display: none')
    expect(block).toContain('var(--data-table-columns-narrow)')
  })

  it('keeps a phone row at least 56 px high', () => {
    const phone = TABLE.slice(TABLE.indexOf('@media (max-width: 47.99em)'))

    expect(phone).toContain('min-height: 3.5rem')
  })
})

describe('the inspector tabs styles', () => {
  it('gives every tab the 44 px touch target variable', () => {
    expect(TABS).toContain('min-height: var(--app-size-hit-min)')
  })
})

describe('the task screens reuse the shared row styles', () => {
  const tasks = css('features/tasks/screens.module.css')

  it('compose the group card, the row bar and the tag chip from shared/ui', () => {
    for (const name of ['groupCard', 'rowMark', 'tagChip']) {
      expect(tasks).toContain(`shared/ui/${name}.module.css`)
    }
  })
})
