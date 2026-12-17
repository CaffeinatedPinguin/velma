import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { ALL_NOTES_SCOPE, NoteRoutePath, NotesScreen } from '../features/notes'
import { appLayoutRoute } from './app'

function NotesPage(): ReactElement {
  return <NotesScreen scope={ALL_NOTES_SCOPE} />
}

export const notesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: NoteRoutePath.NOTES,
  component: NotesPage,
})
