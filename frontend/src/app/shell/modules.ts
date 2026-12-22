import { IconCreditCard, IconListCheck, IconNote } from '@tabler/icons-react'
import { NoteRoutePath } from '../../features/notes'
import { isPaymentsPath, PaymentsRoutePath } from '../../features/payments'
import { RoutePath } from '../../shared/routing/paths'

export function isNotesPath(pathname: string): boolean {
  return pathname.startsWith(NoteRoutePath.NOTES)
}

/** The modules of the app, listed by the sidebar switcher and the phone "More" sheet. */
export const MODULES = [
  {
    to: RoutePath.TODAY,
    label: 'shell.modules.tasks',
    icon: IconListCheck,
    // Tasks own every path that no other module claims.
    isActive: (pathname: string): boolean => !isNotesPath(pathname) && !isPaymentsPath(pathname),
  },
  {
    to: NoteRoutePath.NOTES,
    label: 'shell.modules.notes',
    icon: IconNote,
    isActive: isNotesPath,
  },
  {
    to: PaymentsRoutePath.MONTH,
    label: 'shell.modules.payments',
    icon: IconCreditCard,
    isActive: isPaymentsPath,
  },
] as const
