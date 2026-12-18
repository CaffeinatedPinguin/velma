import type { ReactElement, ReactNode } from 'react'
import { inspectorStyles } from '../../../shared/ui'
import { NoteEditor } from './NoteEditor'

interface NoteCreateHostProps {
  readonly creating: boolean
  readonly listId: string | null
  readonly onClose: () => void
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
  readonly children: ReactNode
}

/**
 * The shell's global "Nowa notatka" editor in the same inspector column as the
 * global task editor. The draft survives a change of the viewport.
 */
export function NoteCreateHost({
  creating,
  listId,
  onClose,
  onDirtyChange,
  children,
}: NoteCreateHostProps): ReactElement {
  return (
    <div className={inspectorStyles.layout} data-editor-open={creating || undefined}>
      <div className={inspectorStyles.content}>{children}</div>
      {creating ? (
        <div className={inspectorStyles.panel} data-full data-editor-open="true">
          <NoteEditor note={null} listId={listId} onClose={onClose} onDirtyChange={onDirtyChange} />
        </div>
      ) : null}
    </div>
  )
}
