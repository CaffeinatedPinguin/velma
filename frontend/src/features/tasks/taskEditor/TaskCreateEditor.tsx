import type { ReactElement, ReactNode } from 'react'
import { useState } from 'react'
import { useBusinessDate } from '../../../shared/date'
import { TaskEditor } from './TaskEditor'
import { inspectorStyles as styles } from '../../../shared/ui'
import { newTaskDraft } from './taskEditorCreateModel'

interface CreatePanelProps {
  readonly listId: string | null
  readonly timeZone: string
  readonly onClose: () => void
  readonly onDirtyChange: (dirty: boolean) => void
}

/**
 * The global "Add" editor. It is the same editor as an existing task, in create
 * mode; the empty draft is fixed at the moment it opens, so a later navigation
 * does not move its default list.
 */
function CreatePanel({ listId, timeZone, onClose, onDirtyChange }: CreatePanelProps): ReactElement {
  const today = useBusinessDate(timeZone)
  const [draft] = useState(() => newTaskDraft(listId))

  return (
    <div className={styles.panel}>
      <TaskEditor
        task={draft}
        create
        timeZone={timeZone}
        today={today}
        onClose={onClose}
        onMissing={() => undefined}
        onDirtyChange={onDirtyChange}
      />
    </div>
  )
}

interface TaskCreateEditorProps {
  readonly creating: boolean
  readonly listId: string | null
  readonly timeZone: string
  readonly onClose: () => void
  readonly onDirtyChange: (dirty: boolean) => void
  /** The routed page; it shares the editor layout, so the inspector reserves its space. */
  readonly children: ReactNode
}

/**
 * The shell's own layout for the global create editor: it wraps the routed page
 * exactly like the task editor of a screen, so the open panel takes the same
 * column and the page keeps the space beside it (the same CSS module, no copy).
 */
export function TaskCreateEditor({
  creating,
  listId,
  timeZone,
  onClose,
  onDirtyChange,
  children,
}: TaskCreateEditorProps): ReactElement {
  return (
    <div className={styles.layout} data-editor-open={creating ? true : undefined}>
      <div className={styles.content}>{children}</div>
      {creating ? (
        <CreatePanel
          listId={listId}
          timeZone={timeZone}
          onClose={onClose}
          onDirtyChange={onDirtyChange}
        />
      ) : null}
    </div>
  )
}
