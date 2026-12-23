import { useReducer } from 'react'
import { MethodTargetKind } from './model'
import type { MethodTarget } from './model'

interface ModeState {
  readonly open: MethodTarget | null
  readonly pending: MethodTarget | null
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
  | { readonly type: typeof ModeActionType.OPEN; readonly target: MethodTarget }
  | { readonly type: typeof ModeActionType.CLOSE }
  | { readonly type: typeof ModeActionType.DIRTY; readonly dirty: boolean }
  | { readonly type: typeof ModeActionType.CANCEL_SWITCH }
  | { readonly type: typeof ModeActionType.CONFIRM_SWITCH }

export function sameTarget(left: MethodTarget | null, right: MethodTarget | null): boolean {
  if (left === null || right === null) {
    return left === right
  }

  if (left.kind === MethodTargetKind.EDIT && right.kind === MethodTargetKind.EDIT) {
    return left.id === right.id
  }

  return left.kind === right.kind
}

function opened(open: MethodTarget | null): ModeState {
  return { open, pending: null, dirty: false }
}

// Another row over a changed draft asks first; over a clean draft it just opens.
function modeReducer(state: ModeState, action: ModeAction): ModeState {
  switch (action.type) {
    case ModeActionType.OPEN:
      if (sameTarget(state.open, action.target)) {
        return state
      }

      return state.dirty ? { ...state, pending: action.target } : opened(action.target)
    case ModeActionType.CLOSE:
      return opened(null)
    case ModeActionType.DIRTY:
      return state.dirty === action.dirty ? state : { ...state, dirty: action.dirty }
    case ModeActionType.CANCEL_SWITCH:
      return { ...state, pending: null }
    case ModeActionType.CONFIRM_SWITCH:
      return state.pending === null ? state : opened(state.pending)
  }
}

export interface MethodModes {
  readonly open: MethodTarget | null
  readonly pendingSwitch: boolean
  readonly openTarget: (target: MethodTarget) => void
  readonly close: () => void
  readonly setDirty: (dirty: boolean) => void
  readonly cancelSwitch: () => void
  readonly confirmSwitch: () => void
}

/** Which form the inspector shows and whether its draft blocks a switch. */
export function useMethodModes(): MethodModes {
  const [state, dispatch] = useReducer(modeReducer, null, opened)

  return {
    open: state.open,
    pendingSwitch: state.pending !== null,
    openTarget: (target) => {
      dispatch({ type: ModeActionType.OPEN, target })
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
