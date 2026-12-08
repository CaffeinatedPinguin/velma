import { Alert } from '@mantine/core'
import { useReducer } from 'react'
import type { Dispatch, ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { DiscardChangesDialog } from '../../../shared/ui'
import { TaskEditor } from './TaskEditor'
import styles from './taskEditor.module.css'

type OpenTask = (task: TaskResponse) => void

const HostActionType = {
  OPEN: 'open',
  ASK: 'ask',
  DISCARD: 'discard',
  CANCEL: 'cancel',
  CLOSE: 'close',
  MISSING: 'missing',
  DIRTY: 'dirty',
} as const

type HostActionType = (typeof HostActionType)[keyof typeof HostActionType]

type HostAction =
  | { readonly type: typeof HostActionType.OPEN; readonly task: TaskResponse }
  | { readonly type: typeof HostActionType.ASK; readonly task: TaskResponse }
  | { readonly type: typeof HostActionType.DISCARD }
  | { readonly type: typeof HostActionType.CANCEL }
  | { readonly type: typeof HostActionType.CLOSE }
  | { readonly type: typeof HostActionType.MISSING }
  | { readonly type: typeof HostActionType.DIRTY; readonly dirty: boolean }

interface HostState {
  readonly editing: TaskResponse | null
  readonly pending: TaskResponse | null
  readonly dirty: boolean
  readonly notice: string | null
}

const EMPTY_HOST_STATE: HostState = { editing: null, pending: null, dirty: false, notice: null }
const MISSING_NOTICE = 'tasks.editor.missing'

function hostReducer(state: HostState, action: HostAction): HostState {
  switch (action.type) {
    case HostActionType.OPEN:
      return { ...EMPTY_HOST_STATE, editing: action.task }
    case HostActionType.ASK:
      return { ...state, pending: action.task, notice: null }
    case HostActionType.DISCARD:
      return state.pending === null ? state : { ...EMPTY_HOST_STATE, editing: state.pending }
    case HostActionType.CANCEL:
      return { ...state, pending: null }
    case HostActionType.CLOSE:
      return { ...state, editing: null }
    case HostActionType.MISSING:
      return { ...EMPTY_HOST_STATE, notice: MISSING_NOTICE }
    case HostActionType.DIRTY:
      return state.dirty === action.dirty ? state : { ...state, dirty: action.dirty }
    default:
      return state
  }
}

interface TaskEditorHostProps {
  readonly timeZone: string
  readonly today: string
  readonly children: (openTask: OpenTask) => ReactNode
}

interface EditorPanelProps {
  readonly task: TaskResponse
  readonly timeZone: string
  readonly today: string
  readonly dispatch: Dispatch<HostAction>
}

function EditorPanel({ task, timeZone, today, dispatch }: EditorPanelProps): ReactElement {
  return (
    <div className={styles.panel}>
      <TaskEditor
        key={task.id}
        task={task}
        create={false}
        timeZone={timeZone}
        today={today}
        onClose={() => {
          dispatch({ type: HostActionType.CLOSE })
        }}
        onMissing={() => {
          dispatch({ type: HostActionType.MISSING })
        }}
        onDirtyChange={(dirty) => {
          dispatch({ type: HostActionType.DIRTY, dirty })
        }}
      />
    </div>
  )
}

/**
 * Owns the selected task and the missing-task notice. The list and the editor
 * share one flex row on the desktop; on the phone the editor replaces the list.
 * A click on another task asks before it drops a changed draft.
 */
export function TaskEditorHost({ timeZone, today, children }: TaskEditorHostProps): ReactElement {
  const { t } = useTranslation()
  const [state, dispatch] = useReducer(hostReducer, EMPTY_HOST_STATE)
  const openTask = (task: TaskResponse): void => {
    if (state.editing !== null && state.editing.id !== task.id && state.dirty) {
      dispatch({ type: HostActionType.ASK, task })
      return
    }
    dispatch({ type: HostActionType.OPEN, task })
  }
  return (
    <div className={styles.layout} data-editor-open={state.editing === null ? undefined : true}>
      <div className={styles.content}>
        {state.notice === null ? null : <Alert color="orange">{t(state.notice)}</Alert>}
        {children(openTask)}
      </div>
      {state.editing === null ? null : (
        <EditorPanel task={state.editing} timeZone={timeZone} today={today} dispatch={dispatch} />
      )}
      {state.pending === null ? null : (
        <DiscardChangesDialog
          onCancel={() => {
            dispatch({ type: HostActionType.CANCEL })
          }}
          onDiscard={() => {
            dispatch({ type: HostActionType.DISCARD })
          }}
        />
      )}
    </div>
  )
}
