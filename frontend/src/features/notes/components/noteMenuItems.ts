import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { NoteFlag } from '../model'
import type { NoteActions } from './noteActions'
import type { NoteMenuItem } from './NoteMenu'

function menuItem(key: string, label: string, danger: boolean, run: () => void): NoteMenuItem {
  return { key, label, disabled: false, danger, onSelect: run }
}

export function useNoteMenuItems(note: NoteResponse, actions: NoteActions): NoteMenuItem[] {
  const { t } = useTranslation()
  if (note.archived) {
    return [
      menuItem('restore', t('notes.actions.restore'), false, () => {
        actions.onPatch(note, NoteFlag.ARCHIVED, false)
      }),
      menuItem('delete', t('notes.actions.delete'), true, () => {
        actions.onDelete(note)
      }),
    ]
  }
  const pinLabel = note.pinned ? t('notes.actions.unpin') : t('notes.actions.pin')
  return [
    menuItem('pin', pinLabel, false, () => {
      actions.onPatch(note, NoteFlag.PINNED, !note.pinned)
    }),
    menuItem('edit', t('notes.actions.edit'), false, () => {
      actions.onEdit(note)
    }),
    menuItem('append', t('notes.actions.append'), false, () => {
      actions.onAppend(note)
    }),
    menuItem('move', t('notes.actions.move'), false, () => {
      actions.onMove(note)
    }),
    menuItem('archive', t('notes.actions.archive'), false, () => {
      actions.onPatch(note, NoteFlag.ARCHIVED, true)
    }),
    menuItem('delete', t('notes.actions.delete'), true, () => {
      actions.onDelete(note)
    }),
  ]
}
