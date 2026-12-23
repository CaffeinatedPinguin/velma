import { useLocalStorage } from '@mantine/hooks'
import type { BoardColumn } from './model'

export interface NoColumnVisibility {
  readonly shown: boolean
  readonly show: () => void
  readonly hide: () => void
}

/**
 * Whether the board shows "Bez kolumny". Without a choice of the person it is
 * shown only while it holds cards; the choice is kept per list in the browser.
 */
function useNoColumnVisibility(listId: string, cardCount: number): NoColumnVisibility {
  const [choice, setChoice] = useLocalStorage<boolean | null>({
    key: `velma.kanban.noColumn.${listId}`,
    defaultValue: null,
    getInitialValueInEffect: false,
  })

  return {
    shown: choice ?? cardCount > 0,
    show: () => {
      setChoice(true)
    },
    hide: () => {
      setChoice(false)
    },
  }
}

export interface BoardNoColumn extends NoColumnVisibility {
  readonly count: number
}

/** A board without real columns has nothing else to show, so nothing is hidden. */
export function useBoardNoColumn({
  listId,
  columns,
}: {
  readonly listId: string
  readonly columns: readonly BoardColumn[]
}): BoardNoColumn {
  const count = columns.find((column) => column.system)?.cards.length ?? 0
  const stored = useNoColumnVisibility(listId, count)

  return { ...stored, count, shown: stored.shown || columns.every((column) => column.system) }
}
