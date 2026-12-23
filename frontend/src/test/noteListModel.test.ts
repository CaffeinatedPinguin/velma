import { describe, expect, it } from 'vitest'
import {
  moveTargetPosition,
  MoveDirection,
  normalizeNoteListName,
  validateNoteListName,
} from '../features/notes/lists/model'
import type { NoteListResponse } from '../shared/api/generated/types'

const LISTS: readonly NoteListResponse[] = [
  { id: 'first', name: 'Praca', position: 1, encrypted: false },
  { id: 'second', name: 'Dom', position: 2, encrypted: false },
]

describe('note list model', () => {
  it('trims and validates the name length', () => {
    expect(normalizeNoteListName('  Dom  ')).toBe('Dom')
    expect(validateNoteListName('   ')).toBe('name_required')
    expect(validateNoteListName('a'.repeat(121))).toBe('name_too_long')
    expect(validateNoteListName('  Dom  ')).toBeNull()
  })

  it('finds the position of the neighbouring list', () => {
    expect(moveTargetPosition(LISTS, 'second', MoveDirection.UP)).toBe(1)
    expect(moveTargetPosition(LISTS, 'first', MoveDirection.UP)).toBeNull()
  })
})
