import type { TFunction } from 'i18next'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DueDraft, DueError } from '../../dueSchedule'
import type { PanelHeading } from '../panelHeading'
import { PanelMode } from '../panelMode'
import {
  changeTimePanelMode,
  hasTimePanelChoice,
  resolveTimePanel,
  setTimePanelEnd,
  setTimePanelStart,
  timePanelDraft,
} from './timePanel'
import type { TimePanelDraft } from './timePanel'

export interface TimePanelModel extends TimePanelDraft {
  readonly heading: PanelHeading
  readonly error: DueError | null
  readonly setMode: (mode: PanelMode) => void
  readonly setStartTime: (value: string) => void
  readonly setEndTime: (value: string) => void
}

export interface TimePanelState {
  readonly model: TimePanelModel
  /** The choice is not in the sheet draft yet, so closing the sheet must ask first. */
  readonly dirty: boolean
  readonly open: () => void
  readonly close: () => void
  /** Applies a valid choice and reports whether the panel may close. */
  readonly apply: () => boolean
}

function panelHeading(t: TFunction, mode: PanelMode): PanelHeading {
  return {
    title: t('tasks.due.timeTitle'),
    subtitle: t(mode === PanelMode.RANGE ? 'tasks.due.timeRange' : 'tasks.due.hourOfDue'),
  }
}

function applyTimePanel(
  panel: TimePanelDraft,
  sameDay: boolean,
  applyTimes: (startTime: string | null, endTime: string | null) => void,
  setError: (error: DueError | null) => void,
): boolean {
  const selection = resolveTimePanel(panel, sameDay)

  if (typeof selection === 'string') {
    setError(selection)

    return false
  }

  applyTimes(selection.startTime, selection.endTime)
  setError(null)

  return true
}

/** The time panel's unsaved choice; it lives above the desktop/phone switch. */
export function useDueTimePanel(
  draft: DueDraft,
  applyTimes: (startTime: string | null, endTime: string | null) => void,
): TimePanelState {
  const { t } = useTranslation()
  const [panel, setPanel] = useState<TimePanelDraft>(() => timePanelDraft(draft))
  const [error, setError] = useState<DueError | null>(null)
  const change = (next: TimePanelDraft): void => {
    setError(null)
    setPanel(next)
  }
  const sameDay = draft.endDate === null || draft.endDate === draft.startDate

  return {
    model: {
      ...panel,
      heading: panelHeading(t, panel.mode),
      error,
      setMode: (mode) => {
        change(changeTimePanelMode(panel, mode))
      },
      setStartTime: (value) => {
        change(setTimePanelStart(panel, value))
      },
      setEndTime: (value) => {
        change(setTimePanelEnd(panel, value))
      },
    },
    dirty: hasTimePanelChoice(panel, draft),
    open: () => {
      setError(null)
      setPanel(timePanelDraft(draft))
    },
    close: () => {
      setError(null)
    },
    apply: () => applyTimePanel(panel, sameDay, applyTimes, setError),
  }
}
