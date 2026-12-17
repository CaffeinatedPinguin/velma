import type { NoteDetailActions } from '../components/NoteDetail'
import type { NoteRowActions } from '../components/NoteRow'
import type { NotesScreenModel } from '../components/useNotesScreenModel'

export interface NotesScreenActions {
  readonly rowActions: NoteRowActions
  readonly detailActions: NoteDetailActions
  readonly deleted: () => void
}

export function useNotesScreenActions(model: NotesScreenModel): NotesScreenActions {
  const rowActions: NoteRowActions = {
    onOpen: (note) => {
      model.setSelectedId(note.id)
    },
    onEdit: model.editor.startEdit,
    onAppend: model.overlays.startAppend,
    onMove: model.overlays.startMove,
    onDelete: model.overlays.startDelete,
    onPatch: model.patchNote,
  }
  const detailActions: NoteDetailActions = {
    ...rowActions,
    onClose: () => {
      model.setSelectedId(null)
    },
  }
  const deleted = (): void => {
    const id = model.overlays.deletingNote?.id
    model.overlays.stopDelete()
    if (id !== undefined && model.selectedId === id) {
      model.setSelectedId(null)
    }
  }
  return { rowActions, detailActions, deleted }
}
