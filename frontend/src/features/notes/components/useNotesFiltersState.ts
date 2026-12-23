import { useMemo, useState } from 'react'
import { NoteFilter, NoteSort, NotesArchiveView } from '../model'
import type { NoteListFilters } from '../model'

export interface NotesFiltersState {
  readonly archiveView: NotesArchiveView
  readonly filter: NoteFilter
  readonly sort: NoteSort
  readonly filters: NoteListFilters
  readonly setArchiveView: (value: NotesArchiveView) => void
  readonly setFilter: (value: NoteFilter) => void
  readonly setSort: (value: NoteSort) => void
  readonly resetFilters: () => void
}

export function useNotesFiltersState(): NotesFiltersState {
  const [archiveView, setArchiveView] = useState<NotesArchiveView>(NotesArchiveView.ACTIVE)
  const [filter, setFilter] = useState<NoteFilter>(NoteFilter.ALL)
  const [sort, setSort] = useState<NoteSort>(NoteSort.UPDATED)
  const filters = useMemo<NoteListFilters>(
    () => ({
      archived: archiveView === NotesArchiveView.ARCHIVED,
      filter,
      sort,
    }),
    [archiveView, filter, sort],
  )

  return {
    archiveView,
    filter,
    sort,
    filters,
    setArchiveView,
    setFilter,
    setSort,
    resetFilters: () => {
      setFilter(NoteFilter.ALL)
    },
  }
}
