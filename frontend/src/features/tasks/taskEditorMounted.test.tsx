import { renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { describe, expect, it } from 'vitest'
import { useMountedRef } from './taskEditor/useTaskEditorSave'

describe('the mounted flag of the task editor', () => {
  it('stays set under StrictMode and drops on unmount', () => {
    const hook = renderHook(() => useMountedRef(), { wrapper: StrictMode })
    const mounted = hook.result.current

    expect(mounted.current).toBe(true)
    hook.unmount()
    expect(mounted.current).toBe(false)
  })
})
