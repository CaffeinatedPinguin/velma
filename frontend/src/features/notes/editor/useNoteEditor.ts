import { useState } from 'react'
import type { NoteResponse } from '../../../shared/api/generated/types'
import type { NoteDraftValues } from '../model'
import { useNoteDraft } from './useNoteDraft'
import type { NoteDraftState } from './useNoteDraft'
import { useNoteSave } from './useNoteSave'
import type { NoteSaveModel } from './useNoteSave'

interface NoteEditorOptions {
  readonly note: NoteResponse | null
  readonly create: boolean
  readonly initial: NoteDraftValues
  readonly listId: string | null
  readonly onClose: () => void
  readonly onSaved: (note: NoteResponse) => void
}

interface NoteDialogs {
  readonly discardOpened: boolean
  readonly deleteOpened: boolean
  readonly requestClose: () => void
  readonly cancelDiscard: () => void
  readonly discard: () => void
  readonly requestDelete: () => void
  readonly cancelDelete: () => void
  readonly deleted: () => void
}

interface DialogState {
  readonly discardOpened: boolean
  readonly deleteOpened: boolean
}

export interface NoteEditorModel extends NoteDraftState, NoteSaveModel, NoteDialogs {
  readonly create: boolean
  readonly listId: string | null
  readonly setListId: (listId: string | null) => void
}

function useDialogs(onClose: () => void, dirty: boolean): NoteDialogs {
  const [state, setState] = useState<DialogState>({
    discardOpened: false,
    deleteOpened: false,
  })
  return {
    discardOpened: state.discardOpened,
    deleteOpened: state.deleteOpened,
    requestClose: () => {
      if (dirty) {
        setState((current) => ({ ...current, discardOpened: true }))
        return
      }
      onClose()
    },
    cancelDiscard: () => {
      setState((current) => ({ ...current, discardOpened: false }))
    },
    discard: () => {
      setState((current) => ({ ...current, discardOpened: false }))
      onClose()
    },
    requestDelete: () => {
      setState((current) => ({ ...current, deleteOpened: true }))
    },
    cancelDelete: () => {
      setState((current) => ({ ...current, deleteOpened: false }))
    },
    deleted: () => {
      setState((current) => ({ ...current, deleteOpened: false }))
    },
  }
}

export function useNoteEditorModel(options: NoteEditorOptions): NoteEditorModel {
  const draft = useNoteDraft(options.initial)
  const [listId, setListId] = useState<string | null>(options.listId)
  const save = useNoteSave({
    note: options.note,
    create: options.create,
    listId,
    values: draft.values,
    canSave: draft.valid && (options.create || draft.dirty),
    onSaved: options.onSaved,
  })
  const dialogs = useDialogs(options.onClose, draft.dirty)
  return { ...draft, ...save, ...dialogs, create: options.create, listId, setListId }
}
