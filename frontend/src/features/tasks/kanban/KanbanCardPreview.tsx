import type { ReactElement } from 'react'
import type { TaskResponse } from '../../../shared/api/generated/types'
import { KanbanCardContent } from './KanbanCardContent'
import styles from './kanban.module.css'

interface CardPreviewProps {
  readonly task: TaskResponse
  readonly tagNames: ReadonlyMap<string, string>
  readonly today: string
}

/**
 * The card that follows the pointer in `<DragOverlay>`: a raised copy of the
 * card body from the mockup, without the drag hooks of the source card.
 */
export function KanbanCardPreview({ task, tagNames, today }: CardPreviewProps): ReactElement {
  return (
    <div className={styles.dragPreview}>
      <KanbanCardContent task={task} tagNames={tagNames} today={today} />
    </div>
  )
}
