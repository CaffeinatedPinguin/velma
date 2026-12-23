import { useReducer, useState } from 'react'
import type { NoteResponse } from '../../../shared/api/generated/types'

export interface AppendHighlight {
  readonly noteId: string
  readonly start: number
  readonly fragmentLength: number
}

interface ModeState {
  readonly openId: string | null
  readonly pendingId: string | null
  readonly dirty: boolean
}

const ModeActionType = {
  OPEN: 'open',
  CLOSE: 'close',
  DIRTY: 'dirty',
  CANCEL_SWITCH: 'cancelSwitch',
  CONFIRM_SWITCH: 'confirmSwitch',
} as const

type ModeAction =
  | { readonly type: typeof ModeActionType.OPEN; readonly id: string }
  | { readonly type: typeof ModeActionType.CLOSE }
  | { readonly type: typeof ModeActionType.DIRTY; readonly dirty: boolean }
  | { readonly type: typeof ModeActionType.CANCEL_SWITCH }
  | { readonly type: typeof ModeActionType.CONFIRM_SWITCH }

function opened(openId: string | null): ModeState {
  return { openId, pendingId: null, dirty: false }
}

// Opening another note over a changed draft asks first, like the task editor.
function modeReducer(state: ModeState, action: ModeAction): ModeState {
  switch (action.type) {
    case ModeActionType.OPEN:
      if (state.openId === action.id) {
        return state
      }

      return state.dirty ? { ...state, pendingId: action.id } : opened(action.id)
    case ModeActionType.CLOSE:
      return opened(null)
    case ModeActionType.DIRTY:
      return state.dirty === action.dirty ? state : { ...state, dirty: action.dirty }
    case ModeActionType.CANCEL_SWITCH:
      return { ...state, pendingId: null }
    case ModeActionType.CONFIRM_SWITCH:
      return state.pendingId === null ? state : opened(state.pendingId)
  }
}

export interface NoteEditorModeState {
  readonly openId: string | null
  readonly pendingSwitch: boolean
  readonly open: (id: string) => void
  readonly close: () => void
  readonly setDirty: (dirty: boolean) => void
  readonly cancelSwitch: () => void
  readonly confirmSwitch: () => void
}

/** Which note the inspector shows and whether its draft blocks a switch. */
export function useNoteEditorModes(initialId: string | null): NoteEditorModeState {
  const [state, dispatch] = useReducer(modeReducer, initialId, opened)

  return {
    openId: state.openId,
    pendingSwitch: state.pendingId !== null,
    open: (id) => {
      dispatch({ type: ModeActionType.OPEN, id })
    },
    close: () => {
      dispatch({ type: ModeActionType.CLOSE })
    },
    setDirty: (dirty) => {
      dispatch({ type: ModeActionType.DIRTY, dirty })
    },
    cancelSwitch: () => {
      dispatch({ type: ModeActionType.CANCEL_SWITCH })
    },
    confirmSwitch: () => {
      dispatch({ type: ModeActionType.CONFIRM_SWITCH })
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
