import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteListResponse } from '../../../shared/api/generated/types'

export const NEW_NOTE_LIST = 'new'

export type EditingNoteList = NoteListResponse | typeof NEW_NOTE_LIST | null

export interface NoteListDialogsModel {
  readonly editing: EditingNoteList
  readonly deleting: NoteListResponse | null
  readonly notice: string | null
  readonly openNew: () => void
  readonly openRename: (list: NoteListResponse) => void
  readonly openDelete: (list: NoteListResponse) => void
  readonly closeEditor: () => void
  readonly closeNew: () => void
  readonly closeDelete: () => void
  readonly handleMissing: () => void
}

export function useNoteListDialogs(): NoteListDialogsModel {
  const { t } = useTranslation()
  const [editing, setEditing] = useState<EditingNoteList>(null)
  const [deleting, setDeleting] = useState<NoteListResponse | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  return {
    editing,
    deleting,
    notice,
    openNew: () => {
      setNotice(null)
      setEditing(NEW_NOTE_LIST)
    },
    openRename: (list) => {
      setNotice(null)
      setEditing(list)
    },
    openDelete: (list) => {
      setNotice(null)
      setDeleting(list)
    },
    closeEditor: () => {
      setEditing(null)
    },
    closeNew: () => {
      setEditing((current) => (current === NEW_NOTE_LIST ? null : current))
    },
    closeDelete: () => {
      setDeleting(null)
    },
    handleMissing: () => {
      setNotice(t('notes.lists.notFound'))
      setEditing(null)
      setDeleting(null)
    },
  }
}
