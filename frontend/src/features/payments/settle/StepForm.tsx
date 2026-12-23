import { Alert, Button, Stack } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useEffect } from 'react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TagChip, useDirtyReport, useOpenFocus } from '../../../shared/ui'
import { useBusinessDate } from '../../../shared/date'
import { daysUntil, formatDayCount } from '../format/days'
import { safeWebAddress } from '../format/webAddress'
import { useSettleOccurrence } from '../occurrences/api/occurrences.queries'
import { FailureKind, failureOf } from '../occurrences/failures'
import { formatDay } from '../occurrences/moments'
import { isSet } from '../occurrences/util'
import { RemindLaterDialog } from '../occurrences/RemindLaterDialog'
import { SettleFields } from '../occurrences/SettleFields'
import { SKIP_REQUEST } from '../occurrences/settleModel'
import type { PaymentOccurrence } from '../occurrences/state'
import { TransferData } from '../occurrences/TransferData'
import { useSettleForm } from '../occurrences/useSettleForm'
import type { SettleFormModel } from '../occurrences/useSettleForm'
import { goneDetailsOf, OutcomeKind, qualifies } from './queueModel'
import styles from './settle.module.css'
import type { SettleSession } from './useSettleSession'

interface StepFormProps {
  readonly occurrence: PaymentOccurrence
  readonly timeZone: string
  readonly session: SettleSession
  /** Somebody settled the payment first: the step reloads it. */
  readonly onConflict: () => void
}

function Sub({
  occurrence,
  today,
}: {
  readonly occurrence: PaymentOccurrence
  readonly today: string
}): ReactElement {
  const { t, i18n } = useTranslation()
  const due = occurrence.dueDate

  return (
    <span className={styles.sub}>
      {due === null || due === undefined ? null : (
        <>
          <span className={occurrence.overdue ? styles.late : undefined}>
            {formatDayCount(t, daysUntil(due, today))}
          </span>
          <span>{formatDay(due, i18n.language)}</span>
        </>
      )}
      {occurrence.tags.map((tag) => (
        <TagChip key={tag.id} name={tag.name} />
      ))}
    </span>
  )
}

function ProviderLink({
  occurrence,
}: {
  readonly occurrence: PaymentOccurrence
}): ReactElement | null {
  const { t } = useTranslation()
  const address = safeWebAddress(occurrence.provider?.url)

  if (address === null) {
    return null
  }

  return (
    <a href={address} target="_blank" rel="noopener noreferrer" className={styles.providerLink}>
      {t('payments.settle.step.providerLink')} ↗
    </a>
  )
}

interface Skipping {
  readonly pending: boolean
  readonly failed: boolean
  readonly run: () => void
}

function useSkip(props: StepFormProps): Skipping {
  const skip = useSettleOccurrence()
  const id = props.occurrence.id

  return {
    pending: skip.isPending,
    failed: skip.isError && failureOf(skip.error).kind !== FailureKind.ALREADY_SETTLED,
    run: () => {
      skip.mutate(
        { id, request: SKIP_REQUEST },
        {
          onSuccess: () => {
            props.session.finish(id, OutcomeKind.SKIPPED)
          },
          onError: (error) => {
            if (failureOf(error).kind === FailureKind.ALREADY_SETTLED) {
              props.onConflict()
            }
          },
        },
      )
    },
  }
}

function Actions(props: {
  readonly paidDisabled: boolean
  readonly pending: boolean
  readonly skip: Skipping
  readonly onPostpone: () => void
  readonly onRemind: () => void
}): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.actions} role="group" aria-label={t('payments.settle.step.actions')}>
      <Button variant="default" onClick={props.skip.run} loading={props.skip.pending}>
        {t('payments.settle.step.skip')}
      </Button>
      <Button variant="default" onClick={props.onPostpone}>
        {t('payments.settle.step.postpone')}
      </Button>
      <Button variant="default" onClick={props.onRemind}>
        {t('payments.settle.step.remind')}
      </Button>
      <Button type="submit" loading={props.pending} disabled={props.paidDisabled || props.pending}>
        {t('payments.settle.step.paid')}
      </Button>
    </div>
  )
}

/** Reports a payment that stopped qualifying, unless a change of its own is on the way. */
function useGoneReport(props: StepFormProps, busy: boolean): void {
  const { occurrence, session } = props
  const today = useBusinessDate(props.timeZone)

  useEffect(() => {
    if (!busy && !qualifies(occurrence, today)) {
      session.gone(occurrence.id, goneDetailsOf(occurrence))
    }
  }, [busy, occurrence, today, session])
}

function useStepSettle(props: StepFormProps): SettleFormModel {
  const { occurrence, session } = props
  const model = useSettleForm({
    occurrence,
    timeZone: props.timeZone,
    onSettled: (paid) => {
      const known = isSet(paid.amount) && isSet(paid.currency)
      const amount = known ? { amount: paid.amount ?? 0, currency: paid.currency ?? '' } : undefined

      session.finish(occurrence.id, OutcomeKind.SETTLED, amount)
    },
    onAlreadySettled: props.onConflict,
  })

  useDirtyReport(model.dirty, session.setDirty)

  return model
}

function SaveFailed(): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" role="alert" title={t('payments.settle.step.saveFailedTitle')}>
      {t('payments.settle.step.saveFailedText')}
    </Alert>
  )
}

function StepColumns(props: {
  readonly model: SettleFormModel
  readonly occurrence: PaymentOccurrence
}): ReactElement {
  return (
    <div className={styles.columns}>
      <SettleFields model={props.model} eager />
      <Stack gap="sm">
        <TransferData provider={props.occurrence.provider} />
        <ProviderLink occurrence={props.occurrence} />
      </Stack>
    </div>
  )
}

function StepActions(props: {
  readonly model: SettleFormModel
  readonly skip: Skipping
  readonly occurrence: PaymentOccurrence
  readonly session: SettleSession
  readonly onRemind: () => void
}): ReactElement {
  return (
    <Actions
      paidDisabled={props.model.errors.amount !== null}
      pending={props.model.pending}
      skip={props.skip}
      onPostpone={() => {
        props.session.postpone(props.occurrence.id)
      }}
      onRemind={props.onRemind}
    />
  )
}

function StepReminder(props: {
  readonly occurrence: PaymentOccurrence
  readonly timeZone: string
  readonly session: SettleSession
  readonly onClose: () => void
}): ReactElement {
  return (
    <RemindLaterDialog
      occurrence={props.occurrence}
      timeZone={props.timeZone}
      onClose={props.onClose}
      onSet={() => {
        props.session.finish(props.occurrence.id, OutcomeKind.REMINDED)
      }}
    />
  )
}

function StepBody(props: {
  readonly model: SettleFormModel
  readonly skip: Skipping
  readonly occurrence: PaymentOccurrence
  readonly session: SettleSession
  readonly timeZone: string
}): ReactElement {
  const { model, occurrence } = props
  const [reminding, remind] = useDisclosure(false)

  return (
    <>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          model.submit()
        }}
      >
        <Stack gap="md">
          <StepColumns model={model} occurrence={occurrence} />
          {model.failure === null && !props.skip.failed ? null : <SaveFailed />}
          <StepActions {...props} onRemind={remind.open} />
        </Stack>
      </form>
      {reminding ? <StepReminder {...props} onClose={remind.close} /> : null}
    </>
  )
}

/**
 * One step: the settle fields, the transfer data and the actions of a payment.
 * It also reports a payment that stopped qualifying (settled elsewhere, its date
 * moved), except while a change of its own is on the way.
 */
export function StepForm(props: StepFormProps): ReactElement {
  const { occurrence, session } = props
  const today = useBusinessDate(props.timeZone)
  const section = useOpenFocus()
  const skip = useSkip(props)
  const model = useStepSettle(props)

  useGoneReport(props, model.pending || skip.pending)

  return (
    <section ref={section} tabIndex={-1} className={styles.card} aria-label={occurrence.title}>
      <div className={styles.stepTitle}>
        <h2>{occurrence.title}</h2>
        <Sub occurrence={occurrence} today={today} />
      </div>
      <StepBody
        model={model}
        skip={skip}
        occurrence={occurrence}
        session={session}
        timeZone={props.timeZone}
      />
    </section>
  )
}
