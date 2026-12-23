import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { PaymentsRoutePath } from '../model'
import { carriedSearch, searchOf } from './monthSearch'
import type { MonthView } from './monthSearch'

/** Where the panel beside the table goes: nowhere, to one payment or to the form of a new one. */
export type PanelTarget =
  | { readonly kind: 'none' }
  | { readonly kind: 'open'; readonly id: string; readonly edit: boolean }
  | { readonly kind: 'add' }

export interface MonthNavigation {
  readonly editing: boolean
  /** True while the person is asked whether to drop a changed draft. */
  readonly asking: boolean
  /** Changes the month, scope or filters; the open panel stays. */
  readonly setView: (view: MonthView) => void
  /** Moves the panel; over a changed draft it asks once first. */
  readonly show: (target: PanelTarget) => void
  /** Opens a payment: the panel on a desktop, its own screen on a phone. */
  readonly openRow: (id: string, edit: boolean) => void
  readonly setEditing: (editing: boolean) => void
  readonly setDirty: (dirty: boolean) => void
  readonly cancel: () => void
  readonly confirm: () => void
}

function viewFor(view: MonthView, target: PanelTarget): MonthView {
  switch (target.kind) {
    case 'none':
      return { ...view, open: null, adding: false }
    case 'open':
      return { ...view, open: target.id, adding: false }
    case 'add':
      return { ...view, open: null, adding: true }
  }
}

function sameTarget(view: MonthView, target: PanelTarget): boolean {
  switch (target.kind) {
    case 'none':
      return view.open === null && !view.adding
    case 'open':
      return view.open === target.id
    case 'add':
      return view.adding
  }
}

/** The month view's moves: the address holds the state, a changed draft blocks a switch. */
export function useMonthNavigation(
  view: MonthView,
  today: string,
  phone: boolean,
): MonthNavigation {
  const navigate = useNavigate()
  const [dirty, setDirty] = useState(false)
  const [editing, setEditing] = useState(false)
  const [pending, setPending] = useState<PanelTarget | null>(null)
  const go = (target: PanelTarget): void => {
    setDirty(false)
    setPending(null)
    setEditing(target.kind === 'open' && target.edit)
    void navigate({ to: PaymentsRoutePath.MONTH, search: searchOf(viewFor(view, target), today) })
  }
  const show = (target: PanelTarget): void => {
    if (sameTarget(view, target) && !(target.kind === 'open' && target.edit && !editing)) {
      return
    }
    if (dirty) {
      setPending(target)
    } else {
      go(target)
    }
  }
  return {
    editing,
    asking: pending !== null,
    setView: (next) => {
      void navigate({ to: PaymentsRoutePath.MONTH, search: searchOf(next, today) })
    },
    show,
    openRow: (id, edit) => {
      if (phone) {
        void navigate({
          to: edit ? PaymentsRoutePath.OCCURRENCE_EDIT : PaymentsRoutePath.OCCURRENCE,
          params: { occurrenceId: id },
          search: carriedSearch(view, today),
        })
        return
      }
      show({ kind: 'open', id, edit })
    },
    setEditing,
    setDirty,
    cancel: () => {
      setPending(null)
    },
    confirm: () => {
      if (pending !== null) {
        go(pending)
      }
    },
  }
}
