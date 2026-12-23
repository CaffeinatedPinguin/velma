import { Alert, Button, Skeleton, Stack, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import { useBusinessDate } from '../../../shared/date'
import { useSettleOccurrence, useOccurrence, useReopenOccurrence } from './api/occurrences.queries'
import { CorrectionForm } from './CorrectionForm'
import { DeleteOccurrenceDialog } from './DeleteOccurrenceDialog'
import { FailureKind, failureOf } from './failures'
import { OccurrenceDetails } from './OccurrenceDetails'
import { OccurrenceMenu } from './OccurrenceMenu'
import { PanelShell } from './PanelShell'
import { SettleDialog } from './SettleDialog'
import { SKIP_REQUEST } from './settleModel'
import { isOpen } from './state'
import { PaymentStatus } from '../../../shared/api/generated/enums'
import type { PaymentOccurrence } from './state'
import styles from './occurrences.module.css'

export interface OccurrenceInspectorProps {
  readonly occurrenceId: string
  /** The IANA zone of the person: "today", the due days and the paid day are counted in it. */
  readonly timeZone: string
  readonly onClose: () => void
  /** Called after a one-off payment was deleted; defaults to `onClose`. */
  readonly onDeleted?: (() => void) | undefined
  /** Whether the correction form is open; leave it out and the panel keeps it itself. */
  readonly editing?: boolean | undefined
  readonly onEditingChange?: ((editing: boolean) => void) | undefined
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
}

const Notice = { NONE: 'none', ALREADY_SETTLED: 'alreadySettled', FAILED: 'failed' } as const
type Notice = (typeof Notice)[keyof typeof Notice]

function statusText(t: ReturnType<typeof useTranslation>['t'], occurrence: PaymentOccurrence): string {
  const status = occurrence.overdue
    ? t('payments.occurrences.status.OVERDUE')
    : t(`payments.occurrences.status.${occurrence.status}`)
  const origin = t(`payments.occurrences.origin.${occurrence.origin}`)
  return origin === '' ? status : `${status} · ${origin}`
}

function NoticeAlert({ notice, onDismiss }: { readonly notice: Notice; readonly onDismiss: () => void }): ReactElement | null {
  const { t } = useTranslation()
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
        onClose={onDismiss}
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

function useEditing(props: OccurrenceInspectorProps): [boolean, (editing: boolean) => void] {
  const [own, setOwn] = useState(false)
  const editing = props.editing ?? own
  return [
    editing,
    (next) => {
      setOwn(next)
      props.onEditingChange?.(next)
    },
  ]
}

interface Actions {
  readonly notice: Notice
  readonly busy: boolean
  readonly dismiss: () => void
  readonly skip: () => void
  readonly reopen: () => void
  readonly alreadySettled: () => void
}

function useActions(occurrence: PaymentOccurrence): Actions {
  const [notice, setNotice] = useState<Notice>(Notice.NONE)
  const settle = useSettleOccurrence()
  const reopen = useReopenOccurrence()
  const onError = (error: unknown): void => {
    setNotice(
      failureOf(error).kind === FailureKind.ALREADY_SETTLED ? Notice.ALREADY_SETTLED : Notice.FAILED,
    )
  }
  return {
    notice,
    busy: settle.isPending || reopen.isPending,
    dismiss: () => {
      setNotice(Notice.NONE)
    },
    skip: () => {
      setNotice(Notice.NONE)
      settle.mutate({ id: occurrence.id, request: SKIP_REQUEST }, { onError })
    },
    reopen: () => {
      setNotice(Notice.NONE)
      reopen.mutate(occurrence.id, { onError })
    },
    alreadySettled: () => {
      setNotice(Notice.ALREADY_SETTLED)
    },
  }
}

function Footer({
  occurrence,
  onFill,
  onSettle,
}: {
  readonly occurrence: PaymentOccurrence
  readonly onFill: () => void
  readonly onSettle: () => void
}): ReactElement {
  const { t } = useTranslation()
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

interface LoadedProps extends OccurrenceInspectorProps {
  readonly occurrence: PaymentOccurrence
}

function LoadedPanel(props: LoadedProps): ReactElement {
  const { t } = useTranslation()
  const { occurrence, timeZone } = props
  const today = useBusinessDate(timeZone)
  const [editing, setEditing] = useEditing(props)
  const [settling, setSettling] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const actions = useActions(occurrence)
  if (editing) {
    return (
      <CorrectionForm
        occurrence={occurrence}
        onSaved={() => {
          setEditing(false)
        }}
        onClose={() => {
          setEditing(false)
        }}
        onDirtyChange={props.onDirtyChange}
      />
    )
  }
  return (
    <>
      <PanelShell
        label={occurrence.title}
        title={occurrence.title}
        status={statusText(t, occurrence)}
        closeLabel={t('payments.occurrences.actions.close')}
        onClose={props.onClose}
        notice={<NoticeAlert notice={actions.notice} onDismiss={actions.dismiss} />}
        actions={
          <>
            <Button
              variant="subtle"
              color="gray"
              onClick={() => {
                setEditing(true)
              }}
            >
              {t('payments.occurrences.actions.edit')}
            </Button>
            <OccurrenceMenu
              occurrence={occurrence}
              busy={actions.busy}
              onSkip={actions.skip}
              onReopen={actions.reopen}
              onDelete={() => {
                setDeleting(true)
              }}
            />
          </>
        }
        footer={
          isOpen(occurrence) ? (
            <Footer
              occurrence={occurrence}
              onFill={() => {
                setEditing(true)
              }}
              onSettle={() => {
                setSettling(true)
              }}
            />
          ) : undefined
        }
      >
        <OccurrenceDetails occurrence={occurrence} timeZone={timeZone} today={today} />
      </PanelShell>
      {settling ? (
        <SettleDialog
          occurrence={occurrence}
          timeZone={timeZone}
          onClose={() => {
            setSettling(false)
          }}
          onSettled={() => {
            setSettling(false)
          }}
          onAlreadySettled={() => {
            setSettling(false)
            actions.alreadySettled()
          }}
        />
      ) : null}
      {deleting ? (
        <DeleteOccurrenceDialog
          occurrenceId={occurrence.id}
          onClose={() => {
            setDeleting(false)
          }}
          onDeleted={props.onDeleted ?? props.onClose}
        />
      ) : null}
    </>
  )
}

function NotFound({ onClose }: { readonly onClose: () => void }): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="sm" p="md" align="flex-start">
      <Text fw={600}>{t('payments.occurrences.notFound.title')}</Text>
      <Button variant="default" onClick={onClose}>
        {t('payments.occurrences.notFound.back')}
      </Button>
    </Stack>
  )
}

/**
 * The details of one occurrence as an inspector panel: the amount and the days,
 * the transfer data, the details, the settle dialog, the correction form and the
 * menu. The month view and the service history put it beside their list inside
 * `<div className={inspectorStyles.panel}>`; the own screen uses the same panel.
 */
export function OccurrenceInspector(props: OccurrenceInspectorProps): ReactElement {
  const { t } = useTranslation()
  const query = useOccurrence(props.occurrenceId)
  if (query.data !== undefined) {
    return <LoadedPanel {...props} occurrence={query.data} />
  }
  if (query.isError) {
    if (isNotFoundException(query.error)) {
      return <NotFound onClose={props.onClose} />
    }
    return (
      <Stack gap="sm" p="md">
        <Alert color="red" role="alert" title={t('payments.occurrences.loadError')}>
          <Button
            variant="default"
            onClick={() => {
              void query.refetch()
            }}
          >
            {t('payments.occurrences.retry')}
          </Button>
        </Alert>
        <Button variant="default" onClick={props.onClose}>
          {t('payments.occurrences.actions.close')}
        </Button>
      </Stack>
    )
  }
  return (
    <Stack gap="sm" p="md" aria-busy="true" aria-label={t('payments.occurrences.loading')}>
      <Skeleton height="1.5rem" width="60%" />
      <Skeleton height="3rem" />
      <Skeleton height="6rem" />
    </Stack>
  )
}
