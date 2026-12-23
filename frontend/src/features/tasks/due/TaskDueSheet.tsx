import { useMediaQuery } from '@mantine/hooks'
import { IconCalendar } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { Recurrence } from '../../../shared/api/generated/enums'
import { useBusinessDate } from '../../../shared/date'
import { languageFromTag } from '../../../shared/i18n/language'
import { AppDialog, DiscardChangesDialog, MOBILE_QUERY } from '../../../shared/ui'
import styles from '../due.module.css'
import type { TaskDueValue } from './dueSchedule'
import { DuePanel } from './panels/DuePanel'
import { useDuePanel } from './panels/useDuePanel'
import type { DuePanelModel } from './panels/useDuePanel'
import { DueSheetBody } from './sheet/DueSheetBody'
import { useDiscardPrompt } from './sheet/useDiscardPrompt'
import { useDueDraft } from './useDueDraft'
import type { DueSheetErrors, DueSheetResult } from './useDueDraft'

const SHEET_WITH_PANEL_SIZE = '46rem'
const SHEET_SIZE = '22.5rem'

interface TaskDueSheetProps {
  readonly value: TaskDueValue
  readonly reminders: readonly number[]
  readonly recurrence: Recurrence | null
  readonly timeZone: string
  readonly fieldErrors?: DueSheetErrors
  readonly onClose: () => void
  readonly onConfirm: (result: DueSheetResult) => void
}

interface DueSheetProps extends TaskDueSheetProps {
  readonly today: string
}

interface DueSheetState {
  readonly draft: ReturnType<typeof useDueDraft>
  readonly panels: DuePanelModel
  readonly isPhone: boolean
  readonly discard: ReturnType<typeof useDiscardPrompt>
  readonly locale: string
}

function sheetPanel(
  panels: DuePanelModel,
  today: string,
  locale: string,
  isPhone: boolean,
): ReactElement | null {
  return panels.open === null ? null : (
    <DuePanel panels={panels} today={today} locale={locale} isPhone={isPhone} />
  )
}

function sheetSize(panelOpen: boolean): string {
  return panelOpen ? SHEET_WITH_PANEL_SIZE : SHEET_SIZE
}

function useDueSheetState(props: DueSheetProps): DueSheetState {
  const { i18n } = useTranslation()
  const draft = useDueDraft({
    value: props.value,
    reminders: props.reminders,
    recurrence: props.recurrence,
    today: props.today,
    fieldErrors: props.fieldErrors,
    onConfirm: props.onConfirm,
  })
  const panels = useDuePanel(draft.draft, draft.applyDates, draft.applyTimes)
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const discard = useDiscardPrompt(draft.dirty || panels.dirty, props.onClose)
  const locale = languageFromTag(i18n.language)

  return { draft, panels, isPhone, discard, locale }
}

function DueSheet(props: DueSheetProps): ReactElement {
  const { t } = useTranslation()
  const state = useDueSheetState(props)
  const { draft, panels, isPhone, discard, locale } = state

  return (
    <>
      <AppDialog
        title={t('tasks.due.title')}
        onClose={discard.requestClose}
        icon={IconCalendar}
        withCloseButton={false}
        contentClassName={styles.sheet}
        size={isPhone ? undefined : sheetSize(panels.open !== null)}
      >
        <DueSheetBody
          model={draft}
          locale={locale}
          today={props.today}
          panel={isPhone ? null : sheetPanel(panels, props.today, locale, false)}
          isPhone={isPhone}
          onCancel={discard.requestClose}
          onOpenDate={panels.openDate}
          onOpenTime={panels.openTime}
        />
      </AppDialog>
      {isPhone ? sheetPanel(panels, props.today, locale, true) : null}
      {discard.opened ? (
        <DiscardChangesDialog onCancel={discard.cancel} onDiscard={props.onClose} />
      ) : null}
    </>
  )
}

function valueKey(props: TaskDueSheetProps): string {
  return JSON.stringify({
    value: props.value,
    reminders: props.reminders,
    recurrence: props.recurrence,
  })
}

/**
 * The standalone "Set due date" sheet from the accepted mockup. A changed value
 * remounts the draft; while the sheet is open the caller passes the current value.
 */
export function TaskDueSheet(props: TaskDueSheetProps): ReactElement {
  const today = useBusinessDate(props.timeZone)

  return <DueSheet key={valueKey(props)} {...props} today={today} />
}
