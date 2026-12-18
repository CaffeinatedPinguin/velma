import { useState } from 'react'
import { isDraftDirty, validateNoteDraft } from '../model'
import type { NoteDraftErrors, NoteDraftValues } from '../model'

export interface NoteDraftState {
  readonly values: NoteDraftValues
  readonly dirty: boolean
  readonly contentDirty: boolean
  readonly contentTouched: boolean
  readonly errors: NoteDraftErrors
  readonly valid: boolean
  readonly setTitle: (value: string) => void
  readonly setContent: (value: string) => void
  readonly touchContent: () => void
  readonly setTagIds: (value: string[]) => void
}

interface DraftState {
  readonly base: NoteDraftValues
  readonly values: NoteDraftValues
}

/** A field the person did not change follows the note; a changed one keeps the edit. */
function rebase({ base, values }: DraftState, next: NoteDraftValues): DraftState {
  const untouchedTags = !isDraftDirty({ ...base, tagIds: values.tagIds }, base)
  return {
    base: next,
    values: {
      title: values.title === base.title ? next.title : values.title,
      content: values.content === base.content ? next.content : values.content,
      tagIds: untouchedTags ? next.tagIds : values.tagIds,
    },
  }
}

export function useNoteDraft(initial: NoteDraftValues): NoteDraftState {
  const [state, setState] = useState<DraftState>({ base: initial, values: initial })
  const [contentTouched, setContentTouched] = useState(false)
  if (isDraftDirty(initial, state.base)) {
    setState((current) => rebase(current, initial))
  }
  const { base, values } = state
  const errors = validateNoteDraft(values)
  const valid = errors.title === null && errors.content === null && errors.tags === null
  const dirty = isDraftDirty(values, base)
  const change = (patch: Partial<NoteDraftValues>): void => {
    setState((current) => ({ ...current, values: { ...current.values, ...patch } }))
  }
  return {
    values,
    dirty,
    contentDirty: values.content !== base.content,
    contentTouched,
    errors,
    valid,
    setTitle: (title) => {
      change({ title })
    },
    setContent: (content) => {
      setContentTouched(true)
      change({ content })
    },
    touchContent: () => {
      if (dirty) {
        setContentTouched(true)
      }
    },
    setTagIds: (tagIds) => {
      change({ tagIds: [...tagIds] })
    },
  }
}
