import { useLocalStorage } from '@mantine/hooks'

export const ListViewMode = {
  LIST: 'list',
  KANBAN: 'kanban',
} as const

export type ListViewMode = (typeof ListViewMode)[keyof typeof ListViewMode]

export interface ListViewPreference {
  readonly mode: ListViewMode
  readonly setMode: (mode: ListViewMode) => void
}

// One key per list, so each list remembers its own List/Kanban choice (spec §6).
const STORAGE_KEY_PREFIX = 'velma.tasks.listView.'

/** A stored value is a preference, not a contract: anything unknown means List. */
function deserializeMode(value: string | undefined): ListViewMode {
  if (value === undefined) {
    return ListViewMode.LIST
  }

  try {
    const parsed: unknown = JSON.parse(value)

    return parsed === ListViewMode.KANBAN ? ListViewMode.KANBAN : ListViewMode.LIST
  } catch {
    return ListViewMode.LIST
  }
}

/**
 * The remembered List/Kanban view of one list. The address chooses the view
 * when it names one; otherwise this preference decides.
 */
export function useListViewMode(listId: string): ListViewPreference {
  const [mode, setMode] = useLocalStorage<ListViewMode>({
    key: `${STORAGE_KEY_PREFIX}${listId}`,
    defaultValue: ListViewMode.LIST,
    getInitialValueInEffect: false,
    deserialize: deserializeMode,
  })

  return { mode, setMode }
}
