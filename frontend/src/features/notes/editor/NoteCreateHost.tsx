import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement, ReactNode } from 'react'
import { MOBILE_QUERY } from '../../../shared/ui'
import styles from '../notes.module.css'
import { NoteEditor } from './NoteEditor'

interface NoteCreateHostProps {
  readonly creating: boolean
  readonly listId: string | null
  readonly onClose: () => void
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
  readonly children: ReactNode
}

/**
 * The shell's global "Nowa notatka" editor. The draft lives above the desktop
 * and phone presentations, so changing the viewport keeps it.
 */
export function NoteCreateHost({
  creating,
  listId,
  onClose,
  onDirtyChange,
  children,
}: NoteCreateHostProps): ReactElement {
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  return (
    <div className={styles.globalLayout} data-open={creating || undefined}>
      <div className={styles.globalContent} data-hidden={creating && isPhone ? true : undefined}>
        {children}
      </div>
      {creating ? (
        <div
          className={isPhone ? styles.globalOverlay : styles.globalPanel}
          data-editor-open="true"
        >
          <NoteEditor
            note={null}
            create
            listId={listId}
            onClose={onClose}
            onSaved={onClose}
            onDirtyChange={onDirtyChange}
          />
        </div>
      ) : null}
    </div>
  )
}
