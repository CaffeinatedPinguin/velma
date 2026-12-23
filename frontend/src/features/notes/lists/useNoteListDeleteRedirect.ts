import { useNavigate, useRouterState } from '@tanstack/react-router'
import { noteListPath, NoteRoutePath } from '../model'
import { lastActiveNoteListId, rememberActiveNoteList } from './activeNoteList'

/** Deleting the list shown by the current address leaves it for All notes. */
export function useNoteListDeleteRedirect(): (listId: string) => void {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  return (listId) => {
    const active = lastActiveNoteListId()

    if (pathname === noteListPath(listId) || active === listId) {
      rememberActiveNoteList(null)
      void navigate({ to: NoteRoutePath.NOTES, replace: true })
    }
  }
}
