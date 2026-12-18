import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useNoteEditorModes } from '../features/notes/components/useNoteModes'
import type { NoteResponse } from '../shared/api/generated/types'

function note(id: string, title: string): NoteResponse {
  return {
    id,
    title,
    content: '',
    listId: null,
    tagIds: [],
    pinned: false,
    archived: false,
    createdAt: '',
    updatedAt: '',
  }
}

describe('the note editor switch guard', () => {
  it('keeps a dirty edit when the switch is cancelled and replaces it when confirmed', () => {
    const first = note('a', 'A')
    const second = note('b', 'B')
    const { result } = renderHook(() => useNoteEditorModes())
    act(() => {
      result.current.startEdit(first)
    })
    act(() => {
      result.current.setDirty(true)
    })
    act(() => {
      result.current.startEdit(second)
    })
    expect(result.current.pendingSwitch).toBe(true)
    expect(result.current.editingNote).toBe(first)
    act(() => {
      result.current.cancelSwitch()
    })
    expect(result.current.pendingSwitch).toBe(false)
    expect(result.current.editingNote).toBe(first)
    act(() => {
      result.current.startEdit(second)
    })
    act(() => {
      result.current.confirmSwitch()
    })
    expect(result.current.editingNote).toBe(second)
  })
})

describe('the local create draft switch guard', () => {
  it('asks before replacing a dirty create draft', () => {
    const target = note('b', 'B')
    const { result } = renderHook(() => useNoteEditorModes())
    act(() => {
      result.current.startCreate()
    })
    act(() => {
      result.current.setDirty(true)
    })
    act(() => {
      result.current.startEdit(target)
    })
    expect(result.current.pendingSwitch).toBe(true)
    expect(result.current.creating).toBe(true)
    act(() => {
      result.current.cancelSwitch()
    })
    expect(result.current.creating).toBe(true)
    expect(result.current.editingNote).toBeNull()
  })
})
