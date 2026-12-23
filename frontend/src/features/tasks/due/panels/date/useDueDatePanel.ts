import type { TFunction } from 'i18next'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DueDraft, DueError } from '../../dueSchedule'
import type { PanelHeading } from '../panelHeading'
import { PanelMode } from '../panelMode'
import {
  changeDatePanelMode,
  datePanelDraft,
  hasDatePanelChoice,
  resolveDatePanel,
  selectDatePanelDay,
  selectDatePanelRange,
} from './datePanel'
import type { DatePanelDraft } from './datePanel'

export interface DatePanelModel extends DatePanelDraft {
  readonly heading: PanelHeading
  readonly error: DueError | null
  readonly setMode: (mode: PanelMode) => void
  readonly setDay: (day: string | null) => void
  readonly setRange: (range: readonly [string | null, string | null]) => void
}

export interface DatePanelState {
  readonly model: DatePanelModel
  /** The choice is not in the sheet draft yet, so closing the sheet must ask first. */
  readonly dirty: boolean
  readonly open: () => void
  readonly close: () => void
  /** Applies a valid choice and reports whether the panel may close. */
  readonly apply: () => boolean
}

function panelHeading(t: TFunction, mode: PanelMode): PanelHeading {
  return {
    title: t('tasks.due.dateTitle'),
    subtitle: t(mode === PanelMode.RANGE ? 'tasks.due.dateRange' : 'tasks.due.singleDay'),
  }
}

function applyDatePanel(
  panel: DatePanelDraft,
  applyDates: (startDate: string, endDate: string | null) => void,
  setError: (error: DueError | null) => void,
): boolean {
  const selection = resolveDatePanel(panel)

  if (typeof selection === 'string') {
    setError(selection)

    return false
  }

  applyDates(selection.startDate, selection.endDate)
  setError(null)

  return true
}

/** The date panel's unsaved choice; it lives above the desktop/phone switch. */
export function useDueDatePanel(
  draft: DueDraft,
  applyDates: (startDate: string, endDate: string | null) => void,
): DatePanelState {
  const { t } = useTranslation()
  const [panel, setPanel] = useState<DatePanelDraft>(() => datePanelDraft(draft))
  const [error, setError] = useState<DueError | null>(null)
  const change = (next: DatePanelDraft): void => {
    setError(null)
    setPanel(next)
  }

  return {
    model: {
      ...panel,
      heading: panelHeading(t, panel.mode),
      error,
      setMode: (mode) => {
        change(changeDatePanelMode(panel, mode))
      },
      setDay: (day) => {
        change(selectDatePanelDay(panel, day))
      },
      setRange: (range) => {
        change(selectDatePanelRange(panel, range))
      },
    },
    dirty: hasDatePanelChoice(panel, draft),
    open: () => {
      setError(null)
      setPanel(datePanelDraft(draft))
    },
    close: () => {
      setError(null)
    },
    apply: () => applyDatePanel(panel, applyDates, setError),
  }
}
