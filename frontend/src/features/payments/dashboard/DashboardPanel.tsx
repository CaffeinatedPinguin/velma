import type { ReactElement } from 'react'
import { OccurrenceInspector } from '../occurrences/OccurrenceInspector'
import { PaymentForm } from '../occurrences/PaymentForm'
import type { MonthView } from './monthSearch'
import type { MonthNavigation } from './useMonthNavigation'

interface PanelProps {
  readonly view: MonthView
  readonly timeZone: string
  readonly nav: MonthNavigation
}

/** The inspector beside the table: the form of a new payment, or the details of one. */
export function DashboardPanel({ view, timeZone, nav }: PanelProps): ReactElement | null {
  const close = (): void => {
    nav.show({ kind: 'none' })
  }

  if (view.adding) {
    return (
      <PaymentForm
        onClose={close}
        onSaved={(occurrence) => {
          nav.show({ kind: 'open', id: occurrence.id, edit: false })
        }}
        onDirtyChange={nav.setDirty}
      />
    )
  }

  if (view.open === null) {
    return null
  }

  return (
    <OccurrenceInspector
      key={view.open}
      occurrenceId={view.open}
      timeZone={timeZone}
      editing={nav.editing}
      onEditingChange={nav.setEditing}
      onDirtyChange={nav.setDirty}
      onClose={close}
    />
  )
}
