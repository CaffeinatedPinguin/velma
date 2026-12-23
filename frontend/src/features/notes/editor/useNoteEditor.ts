import { useState } from 'react'
import type { NoteResponse } from '../../../shared/api/generated/types'
import type { NoteDraftValues } from '../model'
import { useNoteDraft } from './useNoteDraft'
import type { NoteDraftState } from './useNoteDraft'
import { useNoteSave } from './useNoteSave'
import type { NoteSaveModel } from './useNoteSave'

interface NoteEditorOptions {
  readonly note: NoteResponse | null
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
  // Undefined while untouched, so a move made elsewhere still shows up here.
  const [picked, setListId] = useState<string | null | undefined>(undefined)
  const listId = picked === undefined ? options.listId : picked
  const listChanged = options.note !== null && listId !== options.listId
  const dirty = draft.dirty || listChanged
  const create = options.note === null
  const save = useNoteSave({
    note: options.note,
    listId,
    values: draft.values,
    contentChanged: draft.dirty,
    listChanged,
    canSave: draft.valid && (create || dirty),
    onSaved: options.onSaved,
  })
  const dialogs = useDialogs(options.onClose, dirty)

  return { ...draft, ...save, ...dialogs, dirty, create, listId, setListId }
}
