import { IconListCheck, IconNote } from '@tabler/icons-react'
import { NoteRoutePath } from '../../features/notes'
import { RoutePath } from '../../shared/routing/paths'

/** Tasks own every path that no other module claims. */
export function isNotesPath(pathname: string): boolean {
  return pathname.startsWith(NoteRoutePath.NOTES)
}

/** The modules of the app, listed by the sidebar switcher and the phone "More" sheet. */
export const MODULES = [
  {
    to: RoutePath.TODAY,
    label: 'shell.modules.tasks',
    icon: IconListCheck,
    isActive: (pathname: string): boolean => !isNotesPath(pathname),
  },
  {
    to: NoteRoutePath.NOTES,
    label: 'shell.modules.notes',
    icon: IconNote,
    isActive: isNotesPath,
  },
] as const
