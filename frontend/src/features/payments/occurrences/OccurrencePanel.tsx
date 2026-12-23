import { Alert, Button } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { OccurrenceOrigin, PaymentStatus } from '../../../shared/api/generated/enums'
import { useBusinessDate } from '../../../shared/date'
import { PaymentAttachments } from '../components/PaymentAttachments'
import { AttachmentOwner } from '../components/paymentAttachments'
import { CorrectionForm } from './CorrectionForm'
import { DeleteOccurrenceDialog } from './DeleteOccurrenceDialog'
import { OccurrenceDetails } from './OccurrenceDetails'
import { OccurrenceMenu } from './OccurrenceMenu'
import { PanelFooter, PanelShell } from './PanelShell'
import { RemindLaterDialog } from './RemindLaterDialog'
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

  if (occurrence.origin === OccurrenceOrigin.SCHEDULE) {
    return status
  }

  return `${status} · ${t(`payments.occurrences.origin.${occurrence.origin}`)}`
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
    <PanelFooter>
      {occurrence.status === PaymentStatus.AWAITING_INVOICE ? (
        <Button variant="default" onClick={onFill}>
          {t('payments.occurrences.actions.fill')}
        </Button>
      ) : null}
      <Button onClick={onSettle}>{t('payments.occurrences.actions.settle')}</Button>
    </PanelFooter>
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

interface Dialogs {
  readonly settling: boolean
  readonly deleting: boolean
  readonly openSettle: () => void
  readonly closeSettle: () => void
  readonly openDelete: () => void
  readonly closeDelete: () => void
  readonly reminding: boolean
  readonly openRemind: () => void
  readonly closeRemind: () => void
}

function useDialogs(): Dialogs {
  const [settling, settle] = useDisclosure(false)
  const [deleting, remove] = useDisclosure(false)
  const [reminding, remind] = useDisclosure(false)

  return {
    settling,
    deleting,
    openSettle: settle.open,
    closeSettle: settle.close,
    openDelete: remove.open,
    closeDelete: remove.close,
    reminding,
    openRemind: remind.open,
    closeRemind: remind.close,
  }
}

interface PartsProps extends OccurrencePanelProps {
  readonly dialogs: Dialogs
  readonly actions: OccurrenceActions
}

function PanelDialogs(props: PartsProps): ReactElement {
  const { occurrence, dialogs } = props

  return (
    <>
      {dialogs.settling ? (
        <SettleDialog
          occurrence={occurrence}
          timeZone={props.timeZone}
          onClose={dialogs.closeSettle}
          onSettled={dialogs.closeSettle}
          onAlreadySettled={() => {
            dialogs.closeSettle()
            props.actions.alreadySettled()
          }}
        />
      ) : null}
      {dialogs.reminding ? (
        <RemindLaterDialog
          occurrence={occurrence}
          timeZone={props.timeZone}
          onClose={dialogs.closeRemind}
          onSet={dialogs.closeRemind}
        />
      ) : null}
      {dialogs.deleting ? (
        <DeleteOccurrenceDialog
          occurrenceId={occurrence.id}
          onClose={dialogs.closeDelete}
          onDeleted={props.onDeleted ?? props.onClose}
        />
      ) : null}
    </>
  )
}

function HeaderActions(props: PartsProps & { readonly onEdit: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <Button variant="subtle" color="gray" onClick={props.onEdit}>
        {t('payments.occurrences.actions.edit')}
      </Button>
      <OccurrenceMenu
        occurrence={props.occurrence}
        busy={props.actions.busy}
        onSkip={props.actions.skip}
        onReopen={props.actions.reopen}
        onDelete={props.dialogs.openDelete}
        reminder={{
          date: props.occurrence.reminderDate,
          onRemind: props.dialogs.openRemind,
          onCancel: props.actions.cancelReminder,
        }}
      />
    </>
  )
}

/** The attachments and, for an open payment, the buttons: both stay below the scroll area. */
function PanelBottom(props: FooterProps): ReactElement {
  const { id } = props.occurrence

  return (
    <>
      <div className={styles.dock}>
        <PaymentAttachments key={id} owner={AttachmentOwner.OCCURRENCE} ownerId={id} />
      </div>
      <Footer {...props} />
    </>
  )
}

/** The details of a loaded occurrence with its menu, its footer and its two dialogs. */
export function OccurrencePanel(props: OccurrencePanelProps): ReactElement {
  const { t } = useTranslation()
  const { occurrence, timeZone } = props
  const today = useBusinessDate(timeZone)
  const [editing, setEditing] = useEditing(props)
  const dialogs = useDialogs()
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

  const parts = { ...props, dialogs, actions }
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
        actions={<HeaderActions {...parts} onEdit={edit} />}
        footer={<PanelBottom occurrence={occurrence} onFill={edit} onSettle={dialogs.openSettle} />}
      >
        <OccurrenceDetails occurrence={occurrence} timeZone={timeZone} today={today} />
      </PanelShell>
      <PanelDialogs {...parts} />
    </>
  )
}
