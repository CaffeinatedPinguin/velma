import type { NoteRowActions } from '../components/NoteRow'
import type { NotesScreenModel } from '../components/useNotesScreenModel'

export interface NotesScreenActions {
  readonly rowActions: NoteRowActions
  readonly deleted: () => void
}

export function useNotesScreenActions(model: NotesScreenModel): NotesScreenActions {
  const rowActions: NoteRowActions = {
    onOpen: (note) => {
      model.editor.open(note.id)
    },
    onAppend: model.overlays.startAppend,
    onMove: model.overlays.startMove,
    onDelete: model.overlays.startDelete,
    onPatch: model.patchNote,
  }
  const deleted = (): void => {
    const id = model.overlays.deletingNote?.id

    model.overlays.stopDelete()
    if (id !== undefined && model.editor.openId === id) {
      model.editor.close()
    }
  }

  return { rowActions, deleted }
}
