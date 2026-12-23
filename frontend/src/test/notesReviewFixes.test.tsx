import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useNoteEditorModes } from '../features/notes/components/useNoteModes'

describe('the note editor switch guard', () => {
  it('keeps a dirty draft when the switch is cancelled and replaces it when confirmed', () => {
    const { result } = renderHook(() => useNoteEditorModes(null))

    act(() => {
      result.current.open('a')
    })
    act(() => {
      result.current.setDirty(true)
    })
    act(() => {
      result.current.open('b')
    })
    expect(result.current.pendingSwitch).toBe(true)
    expect(result.current.openId).toBe('a')
    act(() => {
      result.current.cancelSwitch()
    })
    expect(result.current.pendingSwitch).toBe(false)
    expect(result.current.openId).toBe('a')
    act(() => {
      result.current.open('b')
    })
    act(() => {
      result.current.confirmSwitch()
    })
    expect(result.current.openId).toBe('b')
  })
})
