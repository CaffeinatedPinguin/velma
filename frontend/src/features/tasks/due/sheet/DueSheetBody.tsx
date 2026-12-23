import { Group, Stack, Switch } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FieldError } from '../../../../shared/ui'
import type { DueDraftModel } from '../useDueDraft'
import { RecurrenceRow } from './RecurrenceRow'
import { RemindersSection } from './RemindersSection'
import { DuePresets } from './DuePresets'
import { DueSheetFooter } from './DueSheetFooter'
import { DueTiles } from './DueTiles'
import styles from '../../due.module.css'

function AllDayRow({ model }: { readonly model: DueDraftModel }): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.row}>
      <span className={styles.rowLabel}>{t('tasks.due.allDay')}</span>
      <Switch
        aria-label={t('tasks.due.allDay')}
        checked={model.draft.startTime === null}
        onChange={(event) => {
          model.setAllDay(event.currentTarget.checked)
        }}
      />
    </div>
  )
}

interface DueSheetContentProps {
  readonly model: DueDraftModel
  readonly locale: string
  readonly today: string
  readonly onOpenDate: () => void
  readonly onOpenTime: () => void
}

function DueSheetContent(props: DueSheetContentProps): ReactElement {
  const { t } = useTranslation()
  const { model } = props
  const message =
    model.fieldError ?? (model.error === null ? null : t(`tasks.due.error.${model.error}`))

  return (
    <>
      <div className={styles.topSection}>
        <DuePresets onPreset={model.applyPreset} draft={model.draft} today={props.today} />
        <DueTiles
          model={model}
          locale={props.locale}
          onOpenDate={props.onOpenDate}
          onOpenTime={props.onOpenTime}
        />
        {message === null ? null : (
          <div className={styles.errorBlock}>
            <FieldError message={message} />
          </div>
        )}
      </div>
      <AllDayRow model={model} />
      <RemindersSection model={model} />
      <RecurrenceRow model={model} />
    </>
  )
}

interface DueSheetBodyProps {
  readonly model: DueDraftModel
  readonly locale: string
  readonly today: string
  readonly panel: ReactNode
  readonly isPhone: boolean
  readonly onCancel: () => void
  readonly onOpenDate: () => void
  readonly onOpenTime: () => void
}

/** The main window with the three rows and the footer; the panel stands beside it. */
export function DueSheetBody(props: DueSheetBodyProps): ReactElement {
  const { model } = props

  return (
    <Group align="flex-start" wrap="nowrap" gap="lg" className={styles.columns}>
      <Stack gap={0} className={styles.mainColumn}>
        <DueSheetContent
          model={model}
          locale={props.locale}
          today={props.today}
          onOpenDate={props.onOpenDate}
          onOpenTime={props.onOpenTime}
        />
        <DueSheetFooter
          isPhone={props.isPhone}
          panelOpen={props.panel !== null}
          dirty={model.dirty}
          canClear={model.canClear}
          canConfirm={model.canConfirm}
          onClear={model.clear}
          onCancel={props.onCancel}
          onConfirm={model.confirm}
        />
      </Stack>
      {props.panel}
    </Group>
  )
}
