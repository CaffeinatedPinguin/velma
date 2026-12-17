import { useState } from 'react'
import type { NoteResponse } from '../../../shared/api/generated/types'
import type { AppendHighlight } from './NoteDetail'

export interface NoteEditorModeState {
  readonly editingNote: NoteResponse | null
  readonly creating: boolean
  readonly startEdit: (note: NoteResponse) => void
  readonly startCreate: () => void
  readonly stopEdit: () => void
  readonly stopCreate: () => void
}

export function useNoteEditorModes(): NoteEditorModeState {
  const [editingNote, setEditingNote] = useState<NoteResponse | null>(null)
  const [creating, setCreating] = useState(false)
  return {
    editingNote,
    creating,
    startEdit: (note) => {
      setCreating(false)
      setEditingNote(note)
    },
    startCreate: () => {
      setEditingNote(null)
      setCreating(true)
    },
    stopEdit: () => {
      setEditingNote(null)
    },
    stopCreate: () => {
      setCreating(false)
    },
  }
}

export interface NoteOverlayState {
  readonly appendingNote: NoteResponse | null
  readonly movingNote: NoteResponse | null
  readonly deletingNote: NoteResponse | null
  readonly highlight: AppendHighlight | null
  readonly actionError: string | null
  readonly startAppend: (note: NoteResponse) => void
  readonly stopAppend: () => void
  readonly startMove: (note: NoteResponse) => void
  readonly stopMove: () => void
  readonly startDelete: (note: NoteResponse) => void
  readonly stopDelete: () => void
  readonly setHighlight: (highlight: AppendHighlight | null) => void
  readonly setActionError: (message: string | null) => void
}

export function useNoteOverlays(): NoteOverlayState {
  const [appendingNote, setAppendingNote] = useState<NoteResponse | null>(null)
  const [movingNote, setMovingNote] = useState<NoteResponse | null>(null)
  const [deletingNote, setDeletingNote] = useState<NoteResponse | null>(null)
  const [highlight, setHighlight] = useState<AppendHighlight | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  return {
    appendingNote,
    movingNote,
    deletingNote,
    highlight,
    actionError,
    startAppend: setAppendingNote,
    stopAppend: () => {
      setAppendingNote(null)
    },
    startMove: setMovingNote,
    stopMove: () => {
      setMovingNote(null)
    },
    startDelete: setDeletingNote,
    stopDelete: () => {
      setDeletingNote(null)
    },
    setHighlight,
    setActionError,
  }
}

export function useSelectedNote(
  initialId: string | null = null,
): readonly [string | null, (id: string | null) => void] {
  const [selectedId, setSelectedId] = useState<string | null>(initialId)
  return [selectedId, setSelectedId] as const
}
