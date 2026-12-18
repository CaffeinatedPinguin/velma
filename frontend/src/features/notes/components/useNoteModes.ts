import { useReducer, useState } from 'react'
import type { NoteResponse } from '../../../shared/api/generated/types'
import type { AppendHighlight } from './NoteDetail'

const SwitchKind = { EDIT: 'edit', CREATE: 'create' } as const
type SwitchKind = (typeof SwitchKind)[keyof typeof SwitchKind]

type SwitchTarget =
  | { readonly kind: typeof SwitchKind.EDIT; readonly note: NoteResponse }
  | { readonly kind: typeof SwitchKind.CREATE }

const ModeActionType = {
  EDIT: 'edit',
  CREATE: 'create',
  STOP_EDIT: 'stopEdit',
  STOP_CREATE: 'stopCreate',
  DIRTY: 'dirty',
  CANCEL_SWITCH: 'cancelSwitch',
  CONFIRM_SWITCH: 'confirmSwitch',
} as const
type ModeActionType = (typeof ModeActionType)[keyof typeof ModeActionType]

type ModeAction =
  | { readonly type: typeof ModeActionType.EDIT; readonly note: NoteResponse }
  | { readonly type: typeof ModeActionType.CREATE }
  | { readonly type: typeof ModeActionType.STOP_EDIT }
  | { readonly type: typeof ModeActionType.STOP_CREATE }
  | { readonly type: typeof ModeActionType.DIRTY; readonly dirty: boolean }
  | { readonly type: typeof ModeActionType.CANCEL_SWITCH }
  | { readonly type: typeof ModeActionType.CONFIRM_SWITCH }

interface ModeState {
  readonly editingNote: NoteResponse | null
  readonly creating: boolean
  readonly pending: SwitchTarget | null
  readonly dirty: boolean
}

const EMPTY_MODE_STATE: ModeState = {
  editingNote: null,
  creating: false,
  pending: null,
  dirty: false,
}

function applyTarget(target: SwitchTarget): ModeState {
  return {
    editingNote: target.kind === SwitchKind.EDIT ? target.note : null,
    creating: target.kind === SwitchKind.CREATE,
    pending: null,
    dirty: false,
  }
}

function requestTarget(state: ModeState, target: SwitchTarget): ModeState {
  if (target.kind === SwitchKind.EDIT && state.editingNote?.id === target.note.id) {
    return state
  }
  if (target.kind === SwitchKind.CREATE && state.creating) {
    return state
  }
  if ((state.creating || state.editingNote !== null) && state.dirty) {
    return { ...state, pending: target }
  }
  return applyTarget(target)
}

function noteSwitchReducer(state: ModeState, action: ModeAction): ModeState {
  if (action.type === ModeActionType.EDIT) {
    return requestTarget(state, { kind: SwitchKind.EDIT, note: action.note })
  }
  if (action.type === ModeActionType.CREATE) {
    return requestTarget(state, { kind: SwitchKind.CREATE })
  }
  if (action.type === ModeActionType.CANCEL_SWITCH) {
    return state.pending === null ? state : { ...state, pending: null }
  }
  if (action.type === ModeActionType.CONFIRM_SWITCH) {
    return state.pending === null ? state : applyTarget(state.pending)
  }
  return state
}

function modeStateReducer(state: ModeState, action: ModeAction): ModeState {
  if (action.type === ModeActionType.STOP_EDIT) {
    return { ...state, editingNote: null, pending: null, dirty: false }
  }
  if (action.type === ModeActionType.STOP_CREATE) {
    return { ...state, creating: false, pending: null, dirty: false }
  }
  if (action.type === ModeActionType.DIRTY) {
    return state.dirty === action.dirty ? state : { ...state, dirty: action.dirty }
  }
  return noteSwitchReducer(state, action)
}

export interface NoteEditorModeState {
  readonly editingNote: NoteResponse | null
  readonly creating: boolean
  readonly pendingSwitch: boolean
  readonly setDirty: (dirty: boolean) => void
  readonly startEdit: (note: NoteResponse) => void
  readonly startCreate: () => void
  readonly stopEdit: () => void
  readonly stopCreate: () => void
  readonly cancelSwitch: () => void
  readonly confirmSwitch: () => void
}

export function useNoteEditorModes(): NoteEditorModeState {
  const [state, dispatch] = useReducer(modeStateReducer, EMPTY_MODE_STATE)
  return {
    editingNote: state.editingNote,
    creating: state.creating,
    pendingSwitch: state.pending !== null,
    setDirty: (dirty) => {
      dispatch({ type: ModeActionType.DIRTY, dirty })
    },
    startEdit: (note) => {
      dispatch({ type: ModeActionType.EDIT, note })
    },
    startCreate: () => {
      dispatch({ type: ModeActionType.CREATE })
    },
    stopEdit: () => {
      dispatch({ type: ModeActionType.STOP_EDIT })
    },
    stopCreate: () => {
      dispatch({ type: ModeActionType.STOP_CREATE })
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

export function useSelectedNote(
  initialId: string | null = null,
): readonly [string | null, (id: string | null) => void] {
  const [selectedId, setSelectedId] = useState<string | null>(initialId)
  return [selectedId, setSelectedId] as const
}
