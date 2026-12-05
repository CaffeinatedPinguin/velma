import { useState } from 'react'
import { applyPresetToDraft, presetRange } from './duePreset'
import type { DuePreset } from './duePreset'
import {
  applyDatesToDraft,
  applyTimesToDraft,
  dueDraftFromValue,
  dueValueFromDraft,
  EMPTY_DUE_DRAFT,
  isDueDraftDirty,
  setAllDayInDraft,
  validateDueDraft,
} from './dueSchedule'
import type { DueDraft, DueError, TaskDueValue } from './dueSchedule'

export interface DueDraftModel {
  readonly draft: DueDraft
  readonly error: DueError | null
  /** The server error until the first edit of this draft; a newly set error shows again. */
  readonly fieldError: string | undefined
  readonly dirty: boolean
  readonly canConfirm: boolean
  readonly applyPreset: (preset: DuePreset) => void
  readonly applyDates: (startDate: string, endDate: string | null) => void
  readonly applyTimes: (startTime: string | null, endTime: string | null) => void
  readonly setAllDay: (allDay: boolean) => void
  readonly clear: () => void
  readonly confirm: () => void
}

interface DueDraftOptions {
  readonly value: TaskDueValue
  readonly today: string
  readonly fieldError?: string | undefined
  readonly onConfirm: (value: TaskDueValue) => void
}

interface ServerErrorModel {
  readonly shown: string | undefined
  readonly dismiss: () => void
}

/**
 * The server error stays visible until the first edit of the draft. The caller
 * clears the prop before a retry, so a new attempt with the same text shows again.
 */
function useServerError(fieldError: string | undefined): ServerErrorModel {
  const [previous, setPrevious] = useState(fieldError)
  const [dismissed, setDismissed] = useState<string | undefined>(undefined)
  if (previous !== fieldError) {
    setPrevious(fieldError)
    setDismissed(undefined)
  }
  return {
    shown: fieldError === dismissed ? undefined : fieldError,
    dismiss: () => {
      setDismissed(fieldError)
    },
  }
}

export function useDueDraft(options: DueDraftOptions): DueDraftModel {
  const { value, today, fieldError, onConfirm } = options
  const [draft, setDraft] = useState<DueDraft>(() => dueDraftFromValue(value))
  const serverError = useServerError(fieldError)
  const error = validateDueDraft(draft)
  const canConfirm = error === null && serverError.shown === undefined
  const edit = (change: (current: DueDraft) => DueDraft): void => {
    serverError.dismiss()
    setDraft(change)
  }

  return {
    draft,
    error,
    fieldError: serverError.shown,
    dirty: isDueDraftDirty(draft, value),
    canConfirm,
    applyPreset: (preset) => {
      edit((current) => applyPresetToDraft(current, presetRange(preset, today)))
    },
    applyDates: (startDate, endDate) => {
      edit((current) => applyDatesToDraft(current, startDate, endDate))
    },
    applyTimes: (startTime, endTime) => {
      edit((current) => applyTimesToDraft(current, startTime, endTime))
    },
    setAllDay: (allDay) => {
      edit((current) => setAllDayInDraft(current, allDay))
    },
    clear: () => {
      edit(() => EMPTY_DUE_DRAFT)
    },
    confirm: () => {
      if (canConfirm) {
        onConfirm(dueValueFromDraft(draft))
      }
    },
  }
}
