import { Alert, Button, Stack } from '@mantine/core'
import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatMoney } from '../format/money'
import { formatInstantDay } from '../occurrences/moments'
import { isSet } from '../occurrences/util'
import { GoneReason } from './queueModel'
import type { GoneDetails, QueueItem } from './queueModel'
import styles from './settle.module.css'

interface GoneNoticeProps {
  readonly item: QueueItem
  readonly details: GoneDetails
  readonly timeZone: string
  readonly left: number
  /** The step that follows, if any. */
  readonly next: QueueItem | null
  readonly onNext: () => void
}

function paidText(t: TFunction, language: string, props: GoneNoticeProps): string {
  const { details } = props
  const date = isSet(details.paidAt)
    ? formatInstantDay(details.paidAt, props.timeZone, language)
    : ''
  const method = isSet(details.methodName)
    ? t('payments.settle.gone.methodPrefix', { method: details.methodName })
    : ''
  const money =
    isSet(details.amount) && isSet(details.currency)
      ? formatMoney(details.amount, details.currency, language)
      : null

  return money === null
    ? t('payments.settle.gone.paidUnknownAmount', { date, method })
    : t('payments.settle.gone.paid', { amount: money, date, method })
}

function reasonText(t: TFunction, language: string, props: GoneNoticeProps): string {
  switch (props.details.reason) {
    case GoneReason.PAID:
      return paidText(t, language, props)
    case GoneReason.AUTO_SETTLED: {
      const at = props.details.paidAt
      const date = isSet(at) ? formatInstantDay(at, props.timeZone, language) : ''

      return t('payments.settle.gone.autoSettled', { date })
    }

    case GoneReason.SKIPPED:
      return t('payments.settle.gone.skipped')
    case GoneReason.MOVED:
      return t('payments.settle.gone.moved')
  }
}

/**
 * The real state of a payment that stopped qualifying, shown once: the step is
 * not a form any more, and the button moves to the next step.
 */
export function GoneNotice(props: GoneNoticeProps): ReactElement {
  const { t, i18n } = useTranslation()
  const moved = props.details.reason === GoneReason.MOVED

  return (
    <Stack gap="sm">
      <Alert
        color="blue"
        role="status"
        title={t(moved ? 'payments.settle.gone.titleMoved' : 'payments.settle.gone.title')}
      >
        {reasonText(t, i18n.language, props)}{' '}
        {t('payments.settle.gone.left', { count: props.left })}
      </Alert>
      <div className={styles.actions}>
        <Button onClick={props.onNext}>
          {props.next === null
            ? t('payments.settle.gone.last')
            : t('payments.settle.gone.next', { title: props.next.title })}
        </Button>
      </div>
    </Stack>
  )
}
