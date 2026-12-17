import { useState } from 'react'
import { isDraftDirty, validateNoteDraft } from '../model'
import type { NoteDraftErrors, NoteDraftValues } from '../model'

export interface NoteDraftState {
  readonly values: NoteDraftValues
  readonly dirty: boolean
  readonly errors: NoteDraftErrors
  readonly valid: boolean
  readonly setTitle: (value: string) => void
  readonly setContent: (value: string) => void
  readonly setTagIds: (value: string[]) => void
}

export function useNoteDraft(initial: NoteDraftValues): NoteDraftState {
  const [values, setValues] = useState<NoteDraftValues>(initial)
  const errors = validateNoteDraft(values)
  const valid = errors.title === null && errors.content === null && errors.tags === null
  return {
    values,
    dirty: isDraftDirty(values, initial),
    errors,
    valid,
    setTitle: (title) => {
      setValues((current) => ({ ...current, title }))
    },
    setContent: (content) => {
      setValues((current) => ({ ...current, content }))
    },
    setTagIds: (tagIds) => {
      setValues((current) => ({ ...current, tagIds: [...tagIds] }))
    },
  }
}
