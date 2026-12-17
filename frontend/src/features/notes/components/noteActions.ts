import type { NoteResponse } from '../../../shared/api/generated/types'
import type { NoteFlag } from '../model'

export interface NoteActions {
  readonly onEdit: (note: NoteResponse) => void
  readonly onAppend: (note: NoteResponse) => void
  readonly onMove: (note: NoteResponse) => void
  readonly onDelete: (note: NoteResponse) => void
  readonly onPatch: (note: NoteResponse, flag: NoteFlag, value: boolean) => void
}
