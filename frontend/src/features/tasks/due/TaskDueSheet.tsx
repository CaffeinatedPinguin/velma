import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement, ReactNode } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBusinessDate } from '../../../shared/date'
import { languageFromTag } from '../../../shared/i18n/language'
import { AppDialog, DiscardChangesDialog, MOBILE_QUERY } from '../../../shared/ui'
import { DueDatePanel } from './DueDatePanel'
import { DuePanelCard, DuePanelDrawer } from './DuePanelShell'
import { DueSheetBody } from './DueSheetBody'
import { DueTimePanel } from './DueTimePanel'
import { PanelMode } from './duePanel'
import type { TaskDueValue } from './dueSchedule'
import { PanelKind, useDuePanel } from './useDuePanel'
import type { DuePanelModel } from './useDuePanel'
import { useDueDraft } from './useDueDraft'
import type { DueDraftModel } from './useDueDraft'

const SHEET_WITH_PANEL_SIZE = '44rem'

interface TaskDueSheetProps {
  readonly value: TaskDueValue
  readonly timeZone: string
  readonly fieldError?: string | undefined
  readonly onClose: () => void
  readonly onConfirm: (value: TaskDueValue) => void
}

interface DueSheetContentProps extends TaskDueSheetProps {
  readonly today: string
}

interface PanelContentProps {
  readonly panels: DuePanelModel
  readonly today: string
  readonly locale: string
  readonly sameDay: boolean
}

interface SheetDialogProps {
  readonly model: DueDraftModel
  readonly panels: DuePanelModel
  readonly heading: PanelHeading
  readonly today: string
  readonly locale: string
  readonly isPhone: boolean
  readonly content: ReactNode
  readonly onClose: () => void
}

interface PanelFrameProps {
  readonly heading: PanelHeading
  readonly shown: boolean
  readonly children: ReactNode
}

interface PhonePanelProps extends PanelFrameProps {
  readonly panels: DuePanelModel
}

interface PanelHeading {
  readonly title: string
  readonly subtitle: string
}

function valueKey(value: TaskDueValue): string {
  return value === null ? 'none' : JSON.stringify(value)
}

function usePanelHeading(panels: DuePanelModel): PanelHeading {
  const { t } = useTranslation()
  if (panels.open === PanelKind.TIME) {
    return {
      title: t('tasks.due.timeTitle'),
      subtitle: t(
        panels.time.mode === PanelMode.RANGE ? 'tasks.due.timeRange' : 'tasks.due.hourOfDue',
      ),
    }
  }
  return {
    title: t('tasks.due.dateTitle'),
    subtitle: t(
      panels.date.mode === PanelMode.RANGE ? 'tasks.due.dateRange' : 'tasks.due.singleDay',
    ),
  }
}

function PanelContent(props: PanelContentProps): ReactElement | null {
  const { panels } = props
  if (panels.open === PanelKind.DATE) {
    return (
      <DueDatePanel
        panel={panels.date}
        today={props.today}
        locale={props.locale}
        onCancel={panels.close}
        onApply={panels.applyDate}
      />
    )
  }
  if (panels.open === PanelKind.TIME) {
    return (
      <DueTimePanel
        panel={panels.time}
        sameDay={props.sameDay}
        onCancel={panels.close}
        onApply={panels.applyTime}
      />
    )
  }
  return null
}

function PhonePanel({ heading, panels, shown, children }: PhonePanelProps): ReactElement | null {
  return shown ? (
    <DuePanelDrawer title={heading.title} subtitle={heading.subtitle} onClose={panels.close}>
      {children}
    </DuePanelDrawer>
  ) : null
}

function SheetDialog(props: SheetDialogProps): ReactElement {
  const { t } = useTranslation()
  const panelOpen = props.panels.open !== null
  const panel =
    !props.isPhone && panelOpen ? (
      <DuePanelCard title={props.heading.title} subtitle={props.heading.subtitle}>
        {props.content}
      </DuePanelCard>
    ) : null
  return (
    <AppDialog
      title={t('tasks.due.title')}
      onClose={props.onClose}
      size={!props.isPhone && panelOpen ? SHEET_WITH_PANEL_SIZE : undefined}
    >
      <DueSheetBody
        model={props.model}
        locale={props.locale}
        today={props.today}
        isPhone={props.isPhone}
        onCancel={props.onClose}
        onOpenDate={props.panels.openDate}
        onOpenTime={props.panels.openTime}
        panel={panel}
      />
    </AppDialog>
  )
}

interface DiscardPromptProps {
  readonly opened: boolean
  readonly onCancel: () => void
  readonly onDiscard: () => void
}

function DiscardPrompt({ opened, onCancel, onDiscard }: DiscardPromptProps): ReactElement | null {
  return opened ? <DiscardChangesDialog onCancel={onCancel} onDiscard={onDiscard} /> : null
}

function useDueSheetModel(props: DueSheetContentProps) {
  const { i18n } = useTranslation()
  const { today } = props
  const model = useDueDraft({
    value: props.value,
    today,
    fieldError: props.fieldError,
    onConfirm: props.onConfirm,
  })
  const panels = useDuePanel(model.draft, model.applyDates, model.applyTimes)
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const heading = usePanelHeading(panels)
  const locale = languageFromTag(i18n.language)
  const content = (
    <PanelContent
      panels={panels}
      today={today}
      locale={locale}
      sameDay={model.draft.endDate === null || model.draft.endDate === model.draft.startDate}
    />
  )
  return { model, panels, isPhone, heading, content, locale }
}

function DueSheet(props: DueSheetContentProps): ReactElement {
  const { model, panels, isPhone, heading, content, locale } = useDueSheetModel(props)
  const [discardOpened, setDiscardOpened] = useState(false)
  // A pending panel choice is not in the draft yet, so closing the whole sheet
  // must ask about it as well.
  const requestClose = (): void => {
    if (model.dirty || panels.dirty) {
      setDiscardOpened(true)
      return
    }
    props.onClose()
  }
  return (
    <>
      <SheetDialog
        model={model}
        panels={panels}
        heading={heading}
        today={props.today}
        locale={locale}
        isPhone={isPhone}
        content={content}
        onClose={requestClose}
      />
      <PhonePanel heading={heading} panels={panels} shown={isPhone && panels.open !== null}>
        {content}
      </PhonePanel>
      <DiscardPrompt
        opened={discardOpened}
        onCancel={() => {
          setDiscardOpened(false)
        }}
        onDiscard={props.onClose}
      />
    </>
  )
}

/**
 * The standalone "Set due date" sheet from the accepted mockup. A changed value
 * remounts the draft; while the sheet is open the caller passes the current value.
 */
export function TaskDueSheet(props: TaskDueSheetProps): ReactElement {
  const today = useBusinessDate(props.timeZone)
  return <DueSheet key={valueKey(props.value)} {...props} today={today} />
}
