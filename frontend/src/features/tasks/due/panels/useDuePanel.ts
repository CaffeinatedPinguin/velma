import { useState } from 'react'
import type { DueDraft } from '../dueSchedule'
import { useDueDatePanel } from './date/useDueDatePanel'
import type { DatePanelModel, DatePanelState } from './date/useDueDatePanel'
import { useDueTimePanel } from './time/useDueTimePanel'
import type { TimePanelModel, TimePanelState } from './time/useDueTimePanel'

export const PanelKind = {
  DATE: 'date',
  TIME: 'time',
} as const

export type PanelKind = (typeof PanelKind)[keyof typeof PanelKind]

export interface DuePanelModel {
  readonly open: PanelKind | null
  readonly dirty: boolean
  readonly date: DatePanelModel
  readonly time: TimePanelModel
  readonly openDate: () => void
  readonly openTime: () => void
  readonly close: () => void
  readonly applyDate: () => void
  readonly applyTime: () => void
}

function panelDirty(open: PanelKind | null, date: DatePanelState, time: TimePanelState): boolean {
  if (open === PanelKind.DATE) {
    return date.dirty
  }

  if (open === PanelKind.TIME) {
    return time.dirty
  }

  return false
}

/**
 * Which nested panel is open and the two panel choices. The state sits above
 * the desktop/phone switch, so a viewport change neither closes a panel nor
 * loses its unsaved choice (ADR 0008).
 */
export function useDuePanel(
  draft: DueDraft,
  applyDates: (startDate: string, endDate: string | null) => void,
  applyTimes: (startTime: string | null, endTime: string | null) => void,
): DuePanelModel {
  const [open, setOpen] = useState<PanelKind | null>(null)
  const date = useDueDatePanel(draft, applyDates)
  const time = useDueTimePanel(draft, applyTimes)

  return {
    open,
    dirty: panelDirty(open, date, time),
    date: date.model,
    time: time.model,
    openDate: () => {
      date.open()
      setOpen(PanelKind.DATE)
    },
    openTime: () => {
      time.open()
      setOpen(PanelKind.TIME)
    },
    close: () => {
      date.close()
      time.close()
      setOpen(null)
    },
    applyDate: () => {
      if (date.apply()) {
        setOpen(null)
      }
    },
    applyTime: () => {
      if (time.apply()) {
        setOpen(null)
      }
    },
  }
}
