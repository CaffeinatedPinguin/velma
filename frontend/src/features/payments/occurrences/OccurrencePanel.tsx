import { Alert, Button } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PaymentStatus } from '../../../shared/api/generated/enums'
import { useBusinessDate } from '../../../shared/date'
import { CorrectionForm } from './CorrectionForm'
import { DeleteOccurrenceDialog } from './DeleteOccurrenceDialog'
import { OccurrenceDetails } from './OccurrenceDetails'
import { OccurrenceMenu } from './OccurrenceMenu'
import { PanelShell } from './PanelShell'
import { SettleDialog } from './SettleDialog'
import { isOpen } from './state'
import type { PaymentOccurrence } from './state'
import { Notice, useOccurrenceActions } from './useOccurrenceActions'
import type { OccurrenceActions } from './useOccurrenceActions'
import styles from './occurrences.module.css'

export interface OccurrencePanelProps {
  readonly occurrence: PaymentOccurrence
  readonly timeZone: string
  readonly onClose: () => void
  readonly onDeleted?: (() => void) | undefined
  /** Whether the correction form is open; leave it out and the panel keeps it itself. */
  readonly editing?: boolean | undefined
  readonly onEditingChange?: ((editing: boolean) => void) | undefined
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
}

function statusText(t: TFunction, occurrence: PaymentOccurrence): string {
  const status = occurrence.overdue
    ? t('payments.occurrences.status.OVERDUE')
    : t(`payments.occurrences.status.${occurrence.status}`)
  const origin = t(`payments.occurrences.origin.${occurrence.origin}`)
  return origin === '' ? status : `${status} · ${origin}`
}

function NoticeAlert(props: { readonly actions: OccurrenceActions }): ReactElement | null {
  const { t } = useTranslation()
  const { notice } = props.actions
  if (notice === Notice.NONE) {
    return null
  }
  const settled = notice === Notice.ALREADY_SETTLED
  return (
    <div className={styles.notice}>
      <Alert
        color={settled ? 'blue' : 'red'}
        role={settled ? 'status' : 'alert'}
        title={settled ? t('payments.occurrences.notice.alreadySettledTitle') : undefined}
        withCloseButton
        closeButtonLabel={t('payments.occurrences.notice.dismiss')}
        onClose={props.actions.dismiss}
      >
        {t(
          settled
            ? 'payments.occurrences.notice.alreadySettledText'
            : 'payments.occurrences.notice.actionFailed',
        )}
      </Alert>
    </div>
  )
}

interface FooterProps {
  readonly occurrence: PaymentOccurrence
  readonly onFill: () => void
  readonly onSettle: () => void
}

function Footer({ occurrence, onFill, onSettle }: FooterProps): ReactElement | null {
  const { t } = useTranslation()
  if (!isOpen(occurrence)) {
    return null
  }
  return (
    <div className={styles.footerActions}>
      {occurrence.status === PaymentStatus.AWAITING_INVOICE ? (
        <Button variant="default" onClick={onFill}>
          {t('payments.occurrences.actions.fill')}
        </Button>
      ) : null}
      <Button onClick={onSettle}>{t('payments.occurrences.actions.settle')}</Button>
    </div>
  )
}

function useEditing(props: OccurrencePanelProps): [boolean, (editing: boolean) => void] {
  const [own, setOwn] = useState(false)
  return [
    props.editing ?? own,
    (next) => {
      setOwn(next)
      props.onEditingChange?.(next)
    },
  ]
}

/** The details of a loaded occurrence with its menu, its footer and its two dialogs. */
export function OccurrencePanel(props: OccurrencePanelProps): ReactElement {
  const { t } = useTranslation()
  const { occurrence, timeZone } = props
  const today = useBusinessDate(timeZone)
  const [editing, setEditing] = useEditing(props)
  const [settling, settleControl] = useDisclosure(false)
  const [deleting, deleteControl] = useDisclosure(false)
  const actions = useOccurrenceActions(occurrence)
  if (editing) {
    const stop = (): void => {
      setEditing(false)
    }
    return (
      <CorrectionForm
        occurrence={occurrence}
        onSaved={stop}
        onClose={stop}
        onDirtyChange={props.onDirtyChange}
      />
    )
  }
  const edit = (): void => {
    setEditing(true)
  }
  return (
    <>
      <PanelShell
        title={occurrence.title}
        status={statusText(t, occurrence)}
        onClose={props.onClose}
        notice={<NoticeAlert actions={actions} />}
        actions={
          <>
            <Button variant="subtle" color="gray" onClick={edit}>
              {t('payments.occurrences.actions.edit')}
            </Button>
            <OccurrenceMenu
              occurrence={occurrence}
              busy={actions.busy}
              onSkip={actions.skip}
              onReopen={actions.reopen}
              onDelete={deleteControl.open}
            />
          </>
        }
        footer={<Footer occurrence={occurrence} onFill={edit} onSettle={settleControl.open} />}
      >
        <OccurrenceDetails occurrence={occurrence} timeZone={timeZone} today={today} />
      </PanelShell>
      {settling ? (
        <SettleDialog
          occurrence={occurrence}
          timeZone={timeZone}
          onClose={settleControl.close}
          onSettled={settleControl.close}
          onAlreadySettled={() => {
            settleControl.close()
            actions.alreadySettled()
          }}
        />
      ) : null}
      {deleting ? (
        <DeleteOccurrenceDialog
          occurrenceId={occurrence.id}
          onClose={deleteControl.close}
          onDeleted={props.onDeleted ?? props.onClose}
        />
      ) : null}
    </>
  )
}
