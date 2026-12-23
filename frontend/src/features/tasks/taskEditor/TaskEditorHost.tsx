import { Alert } from '@mantine/core'
import { useReducer, useState } from 'react'
import type { Dispatch, ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { DiscardChangesDialog } from '../../../shared/ui'
import { TaskEditor } from './TaskEditor'
import { TaskPreview } from './TaskPreview'
import { inspectorStyles as styles } from '../../../shared/ui'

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
  readonly initialTask?: TaskResponse | undefined
  readonly onClosed?: (() => void) | undefined
  readonly children: (openTask: OpenTask) => ReactNode
}

interface EditorPanelProps {
  readonly task: TaskResponse
  readonly timeZone: string
  readonly today: string
  readonly dispatch: Dispatch<HostAction>
  readonly onClosed: (() => void) | undefined
}

function initialState(task: TaskResponse | undefined): HostState {
  return task === undefined ? EMPTY_HOST_STATE : { ...EMPTY_HOST_STATE, editing: task }
}

function openTaskAction(state: HostState, task: TaskResponse): HostAction {
  if (state.editing !== null && state.editing.id !== task.id && state.dirty) {
    return { type: HostActionType.ASK, task }
  }

  return { type: HostActionType.OPEN, task }
}

type EditingPanelProps = Omit<EditorPanelProps, 'onClosed'> & { readonly onClose: () => void }

function EditingPanel({ task, timeZone, today, dispatch, onClose }: EditingPanelProps) {
  return (
    <TaskEditor
      task={task}
      create={false}
      timeZone={timeZone}
      today={today}
      onClose={onClose}
      onMissing={() => {
        dispatch({ type: HostActionType.MISSING })
      }}
      onDirtyChange={(dirty) => {
        dispatch({ type: HostActionType.DIRTY, dirty })
      }}
    />
  )
}

/** Shows the task read-only until "Edytuj"; another task starts read-only again. */
function EditorPanel({ onClosed, ...props }: EditorPanelProps): ReactElement {
  const [editing, setEditing] = useState(false)
  const close = (): void => {
    props.dispatch({ type: HostActionType.CLOSE })
    onClosed?.()
  }

  return (
    <div className={styles.panel}>
      {editing ? (
        <EditingPanel {...props} onClose={close} />
      ) : (
        <TaskPreview
          task={props.task}
          timeZone={props.timeZone}
          today={props.today}
          onClose={close}
          onEdit={() => {
            setEditing(true)
          }}
        />
      )}
    </div>
  )
}

function Notice({ text }: { readonly text: string | null }): ReactElement | null {
  const { t } = useTranslation()

  return text === null ? null : <Alert color="orange">{t(text)}</Alert>
}

/**
 * Owns the selected task and the missing-task notice. The list and the editor
 * share one flex row on the desktop; on the phone the editor replaces the list.
 * A click on another task asks before it drops a changed draft.
 */
export function TaskEditorHost({
  timeZone,
  today,
  initialTask,
  onClosed,
  children,
}: TaskEditorHostProps): ReactElement {
  const [state, dispatch] = useReducer(hostReducer, initialTask, initialState)
  const openTask = (task: TaskResponse): void => {
    dispatch(openTaskAction(state, task))
  }

  return (
    <div className={styles.layout} data-editor-open={state.editing === null ? undefined : true}>
      <div className={styles.content}>
        <Notice text={state.notice} />
        {children(openTask)}
      </div>
      {state.editing === null ? null : (
        <EditorPanel
          key={state.editing.id}
          task={state.editing}
          timeZone={timeZone}
          today={today}
          dispatch={dispatch}
          onClosed={onClosed}
        />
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
