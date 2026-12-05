import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { useBusinessDate } from '../../../shared/date'
import { languageFromTag } from '../../../shared/i18n/language'
import { AppDialog, DiscardChangesDialog, MOBILE_QUERY } from '../../../shared/ui'
import type { TaskDueValue } from './dueSchedule'
import { DuePanel } from './panels/DuePanel'
import { useDuePanel } from './panels/useDuePanel'
import type { DuePanelModel } from './panels/useDuePanel'
import { DueSheetBody } from './sheet/DueSheetBody'
import { useDiscardPrompt } from './sheet/useDiscardPrompt'
import { useDueDraft } from './useDueDraft'

const SHEET_WITH_PANEL_SIZE = '44rem'

interface TaskDueSheetProps {
  readonly value: TaskDueValue
  readonly timeZone: string
  readonly fieldError?: string | undefined
  readonly onClose: () => void
  readonly onConfirm: (value: TaskDueValue) => void
}

interface DueSheetProps extends TaskDueSheetProps {
  readonly today: string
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

function DueSheet(props: DueSheetProps): ReactElement {
  const { t, i18n } = useTranslation()
  const draft = useDueDraft({
    value: props.value,
    today: props.today,
    fieldError: props.fieldError,
    onConfirm: props.onConfirm,
  })
  const panels = useDuePanel(draft.draft, draft.applyDates, draft.applyTimes)
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const discard = useDiscardPrompt(draft.dirty || panels.dirty, props.onClose)
  const locale = languageFromTag(i18n.language)
  const panel = sheetPanel(panels, props.today, locale, isPhone)
  return (
    <>
      <AppDialog
        title={t('tasks.due.title')}
        onClose={discard.requestClose}
        size={!isPhone && panels.open !== null ? SHEET_WITH_PANEL_SIZE : undefined}
      >
        <DueSheetBody
          model={draft}
          locale={locale}
          today={props.today}
          panel={isPhone ? null : panel}
          isPhone={isPhone}
          onCancel={discard.requestClose}
          onOpenDate={panels.openDate}
          onOpenTime={panels.openTime}
        />
      </AppDialog>
      {isPhone ? panel : null}
      {discard.opened ? (
        <DiscardChangesDialog onCancel={discard.cancel} onDiscard={props.onClose} />
      ) : null}
    </>
  )
}

function valueKey(value: TaskDueValue): string {
  return value === null ? 'none' : JSON.stringify(value)
}

/**
 * The standalone "Set due date" sheet from the accepted mockup. A changed value
 * remounts the draft; while the sheet is open the caller passes the current value.
 */
export function TaskDueSheet(props: TaskDueSheetProps): ReactElement {
  const today = useBusinessDate(props.timeZone)
  return <DueSheet key={valueKey(props.value)} {...props} today={today} />
}
