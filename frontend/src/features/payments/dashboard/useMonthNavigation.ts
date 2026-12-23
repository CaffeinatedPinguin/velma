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

type Navigate = ReturnType<typeof useNavigate>

function showMonth(navigate: Navigate, view: MonthView, today: string): void {
  void navigate({ to: PaymentsRoutePath.MONTH, search: searchOf(view, today) })
}

/** A payment on its own screen (a phone); it carries the month and filters it came from. */
function showOwnScreen(
  navigate: Navigate,
  view: MonthView,
  today: string,
  move: { readonly id: string; readonly edit: boolean },
): void {
  void navigate({
    to: move.edit ? PaymentsRoutePath.OCCURRENCE_EDIT : PaymentsRoutePath.OCCURRENCE,
    params: { occurrenceId: move.id },
    search: carriedSearch(view, today),
  })
}

function isRepeat(view: MonthView, target: PanelTarget, editing: boolean): boolean {
  const asksEdit = target.kind === 'open' && target.edit && !editing

  return sameTarget(view, target) && !asksEdit
}

interface PanelMoves {
  readonly editing: boolean
  readonly asking: boolean
  readonly show: (target: PanelTarget) => void
  readonly setEditing: (editing: boolean) => void
  readonly setDirty: (dirty: boolean) => void
  readonly cancel: () => void
  readonly confirm: () => void
}

/** Moves of the panel beside the table; over a changed draft the person is asked first. */
function usePanelMoves(view: MonthView, today: string): PanelMoves {
  const navigate = useNavigate()
  const [dirty, setDirty] = useState(false)
  const [editing, setEditing] = useState(false)
  const [pending, setPending] = useState<PanelTarget | null>(null)
  const go = (target: PanelTarget): void => {
    setDirty(false)
    setPending(null)
    setEditing(target.kind === 'open' && target.edit)
    showMonth(navigate, viewFor(view, target), today)
  }
  const show = (target: PanelTarget): void => {
    if (isRepeat(view, target, editing)) {
      return
    }

    if (dirty) {
      setPending(target)
    } else {
      go(target)
    }
  }
  const cancel = (): void => {
    setPending(null)
  }
  const confirm = (): void => {
    if (pending !== null) {
      go(pending)
    }
  }

  return { editing, asking: pending !== null, show, setEditing, setDirty, cancel, confirm }
}

/** The month view's moves: the address holds the state, a changed draft blocks a switch. */
export function useMonthNavigation(
  view: MonthView,
  today: string,
  phone: boolean,
): MonthNavigation {
  const navigate = useNavigate()
  const moves = usePanelMoves(view, today)

  return {
    ...moves,
    setView: (next) => {
      showMonth(navigate, next, today)
    },
    openRow: (id, edit) => {
      if (phone) {
        showOwnScreen(navigate, view, today, { id, edit })
      } else {
        moves.show({ kind: 'open', id, edit })
      }
    },
  }
}
