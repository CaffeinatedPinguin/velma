import type { DragStartEvent } from '@dnd-kit/core'
import { useState } from 'react'
import type { TaskResponse } from '../../../shared/api/generated/types'
import type { BoardColumn } from './model'

export interface ActiveCard {
  readonly task: TaskResponse
  readonly width: number | undefined
}

export interface ActiveCardModel {
  readonly active: ActiveCard | null
  readonly start: (event: DragStartEvent) => void
  readonly clear: () => void
}

function findCard(columns: readonly BoardColumn[], id: string): TaskResponse | undefined {
  return columns.flatMap((column) => column.cards).find((card) => card.id === id)
}

/**
 * The card shown in `<DragOverlay>` during a drag, with the source width so the
 * overlay keeps the card's size instead of shrinking to its text.
 */
export function useActiveCard(columns: readonly BoardColumn[]): ActiveCardModel {
  const [active, setActive] = useState<ActiveCard | null>(null)

  return {
    active,
    start: (event) => {
      const task = findCard(columns, String(event.active.id))

      if (task !== undefined) {
        setActive({ task, width: event.active.rect.current.initial?.width })
      }
    },
    clear: () => {
      setActive(null)
    },
  }
}
