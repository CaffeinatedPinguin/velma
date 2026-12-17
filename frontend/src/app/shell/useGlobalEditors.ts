import { useRef, useState } from 'react'
import type { Dispatch, RefObject, SetStateAction } from 'react'

const EditorTarget = { TASK: 'task', NOTE: 'note' } as const
type EditorTarget = (typeof EditorTarget)[keyof typeof EditorTarget]

interface DirtyFlags {
  note: boolean
  taskProbe: () => boolean
}

export interface GlobalEditors {
  readonly creatingTask: boolean
  readonly noteCreating: boolean
  readonly setNoteDirty: (dirty: boolean) => void
  readonly setTaskProbe: (probe: () => boolean) => void
  readonly pendingSwitch: EditorTarget | null
  readonly createTask: () => void
  readonly closeTask: () => void
  readonly createNote: () => void
  readonly closeNote: () => void
  readonly confirmSwitch: () => void
  readonly cancelSwitch: () => void
}

interface EditorState {
  readonly creatingTask: boolean
  readonly noteCreating: boolean
  readonly pendingSwitch: EditorTarget | null
  readonly dirty: RefObject<DirtyFlags>
  readonly openEditor: (target: EditorTarget) => void
  readonly requestEditor: (target: EditorTarget) => void
  readonly setCreatingTask: Dispatch<SetStateAction<boolean>>
  readonly setNoteCreating: Dispatch<SetStateAction<boolean>>
  readonly setPendingSwitch: Dispatch<SetStateAction<EditorTarget | null>>
}

interface TaskActions {
  readonly createTask: () => void
  readonly closeTask: () => void
  readonly setTaskProbe: (probe: () => boolean) => void
}

interface NoteActions {
  readonly createNote: () => void
  readonly closeNote: () => void
  readonly setNoteDirty: (dirty: boolean) => void
}

interface SwitchActions {
  readonly confirmSwitch: () => void
  readonly cancelSwitch: () => void
}

function closeEditor(target: EditorTarget, state: EditorState): void {
  if (target === EditorTarget.TASK) {
    state.setCreatingTask(false)
  } else {
    state.setNoteCreating(false)
    state.dirty.current.note = false
  }
}

function useEditorState(): EditorState {
  const [creatingTask, setCreatingTask] = useState(false)
  const [noteCreating, setNoteCreating] = useState(false)
  const [pendingSwitch, setPendingSwitch] = useState<EditorTarget | null>(null)
  const dirty = useRef<DirtyFlags>({ note: false, taskProbe: () => false })
  const openEditor = (target: EditorTarget): void => {
    setPendingSwitch(null)
    dirty.current = { note: false, taskProbe: dirty.current.taskProbe }
    setCreatingTask(target === EditorTarget.TASK)
    setNoteCreating(target === EditorTarget.NOTE)
  }
  const requestEditor = (target: EditorTarget): void => {
    const active = target === EditorTarget.TASK ? creatingTask : noteCreating
    if (active) {
      return
    }
    const blocked =
      target === EditorTarget.TASK
        ? noteCreating && dirty.current.note
        : creatingTask && dirty.current.taskProbe()
    if (blocked) {
      setPendingSwitch(target)
      return
    }
    openEditor(target)
  }
  return {
    creatingTask,
    noteCreating,
    pendingSwitch,
    dirty,
    openEditor,
    requestEditor,
    setCreatingTask,
    setNoteCreating,
    setPendingSwitch,
  }
}

function useTaskActions(state: EditorState): TaskActions {
  return {
    createTask: () => {
      state.requestEditor(EditorTarget.TASK)
    },
    closeTask: () => {
      closeEditor(EditorTarget.TASK, state)
    },
    setTaskProbe: (probe) => {
      state.dirty.current.taskProbe = probe
    },
  }
}

function useNoteActions(state: EditorState): NoteActions {
  return {
    createNote: () => {
      state.requestEditor(EditorTarget.NOTE)
    },
    closeNote: () => {
      closeEditor(EditorTarget.NOTE, state)
    },
    setNoteDirty: (value) => {
      state.dirty.current.note = value
    },
  }
}

function useSwitchActions(state: EditorState): SwitchActions {
  return {
    confirmSwitch: () => {
      if (state.pendingSwitch !== null) {
        state.openEditor(state.pendingSwitch)
      }
    },
    cancelSwitch: () => {
      state.setPendingSwitch(null)
    },
  }
}

export function useGlobalEditors(): GlobalEditors {
  const state = useEditorState()
  const task = useTaskActions(state)
  const note = useNoteActions(state)
  const switching = useSwitchActions(state)
  return {
    creatingTask: state.creatingTask,
    noteCreating: state.noteCreating,
    pendingSwitch: state.pendingSwitch,
    ...task,
    ...note,
    ...switching,
  }
}
