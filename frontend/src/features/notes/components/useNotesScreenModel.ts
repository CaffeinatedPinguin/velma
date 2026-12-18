import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { useNoteLists, useNoteTags, useNotes, usePatchNoteFlags } from '../api/notes.queries'
import { compareNotes, codePointLength, filterNote, NoteScopeKind, recentCutoff } from '../model'
import type { NoteFlag, NoteListFilters, NoteScope } from '../model'
import { useNotesFiltersState } from './useNotesFiltersState'
import type { NotesFiltersState } from './useNotesFiltersState'
import { useNoteEditorModes, useNoteOverlays, useSelectedNote } from './useNoteModes'

export interface NotesScreenModel {
  readonly notes: readonly NoteResponse[]
  readonly total: number
  readonly hasMore: boolean
  readonly loading: boolean
  readonly error: Error | null
  readonly refreshingError: boolean
  readonly title: string
  readonly listTitle: string | null
  readonly tagNames: ReadonlyMap<string, string>
  readonly filters: NotesFiltersState
  readonly selectedId: string | null
  readonly setSelectedId: (id: string | null) => void
  readonly editor: ReturnType<typeof useNoteEditorModes>
  readonly overlays: ReturnType<typeof useNoteOverlays>
  readonly refetch: () => void
  readonly showMore: () => void
  readonly patchNote: (note: NoteResponse, flag: NoteFlag, value: boolean) => void
}

interface NotesSource {
  readonly notes: readonly NoteResponse[]
  readonly total: number
  readonly hasMore: boolean
  readonly loading: boolean
  readonly error: Error | null
  readonly refreshingError: boolean
  readonly refetch: () => void
  readonly showMore: () => void
}

function screenTitle(
  scope: NoteScope,
  lists: readonly { readonly id: string; readonly name: string }[] | undefined,
  t: (key: string) => string,
): { title: string; listTitle: string | null } {
  if (scope.kind === NoteScopeKind.ALL) {
    return { title: t('notes.nav.all'), listTitle: null }
  }
  if (scope.kind === NoteScopeKind.INBOX) {
    return { title: t('notes.nav.inbox'), listTitle: null }
  }
  const found = lists?.find((list) => list.id === scope.listId)
  return { title: found?.name ?? t('notes.list.listFallback'), listTitle: found?.name ?? null }
}

function visibleNotes(
  raw: readonly NoteResponse[],
  scope: NoteScope,
  filters: NoteListFilters,
  cutoff: string,
): NoteResponse[] {
  return raw
    .filter((note) => filterNote(note, scope, filters, cutoff))
    .slice()
    .sort((left, right) => compareNotes(left, right, filters.sort))
}

function useNotesSource(scope: NoteScope, filters: NoteListFilters): NotesSource {
  const notesQuery = useNotes(scope, filters)
  const raw = notesQuery.data?.pages.flatMap((page) => page.items) ?? []
  const notes = visibleNotes(raw, scope, filters, recentCutoff())
  const lastPage = notesQuery.data?.pages.at(-1)
  return {
    notes,
    total: lastPage?.totalElements ?? notes.length,
    hasMore: notesQuery.hasNextPage,
    loading: notesQuery.isPending,
    error: notesQuery.isError ? notesQuery.error : null,
    refreshingError: notesQuery.isError && notesQuery.data !== undefined,
    refetch: () => {
      void notesQuery.refetch()
    },
    showMore: () => {
      void notesQuery.fetchNextPage()
    },
  }
}

function usePatchNoteAction(
  setActionError: (message: string | null) => void,
): NotesScreenModel['patchNote'] {
  const { t } = useTranslation()
  const patch = usePatchNoteFlags()
  return (note, flag, value) => {
    setActionError(null)
    patch.mutate(
      { id: note.id, flag, value },
      {
        onError: () => {
          setActionError(t('notes.actions.actionError'))
        },
      },
    )
  }
}

export function useNotesScreenModel(
  scope: NoteScope,
  initialNoteId: string | null = null,
): NotesScreenModel {
  const { t } = useTranslation()
  const filters = useNotesFiltersState()
  const [selectedId, setSelectedId] = useSelectedNote(initialNoteId)
  const editor = useNoteEditorModes()
  const overlays = useNoteOverlays()
  const source = useNotesSource(scope, filters.filters)
  const lists = useNoteLists()
  const tags = useNoteTags()
  const heading = screenTitle(scope, lists.data, t)
  const tagNames = new Map((tags.data ?? []).map((tag) => [tag.id, tag.name]))
  const patchNote = usePatchNoteAction(overlays.setActionError)
  return {
    ...source,
    ...heading,
    tagNames,
    filters,
    selectedId,
    setSelectedId,
    editor,
    overlays,
    patchNote,
  }
}

export function appendHighlightOf(
  resultNoteId: string,
  start: number,
  fragment: string,
): { noteId: string; start: number; fragmentLength: number } {
  return { noteId: resultNoteId, start, fragmentLength: codePointLength(fragment) }
}
