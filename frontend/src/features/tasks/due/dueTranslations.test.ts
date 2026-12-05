import { describe, expect, it } from 'vitest'
import { resources } from '../i18n'
import { DueError } from './dueSchedule'

describe('the due-date translations for closed sets', () => {
  it('has both languages for every error code', () => {
    for (const code of Object.values(DueError)) {
      for (const bundle of [resources.pl, resources.en]) {
        expect(bundle.tasks.due.error[code].trim()).not.toBe('')
      }
    }
  })
})
