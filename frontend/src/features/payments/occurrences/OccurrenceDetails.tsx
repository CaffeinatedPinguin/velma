import { Text } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { TFunction } from 'i18next'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { PaymentStatus } from '../../../shared/api/generated/enums'
import { RowMark, RowMarkTone, TagChip } from '../../../shared/ui'
import { MoneyText } from '../components/MoneyText'
import { daysUntil, formatDayCount } from '../format/days'
import { PaymentsRoutePath } from '../model'
import { formatDay, formatInstant, formatInstantDay } from './moments'
import { safeWebAddress } from '../format/webAddress'
import { PaymentAttachments } from '../components/PaymentAttachments'
import { AttachmentOwner } from '../components/paymentAttachments'
import { isPaid } from './state'
import type { PaymentOccurrence } from './state'
import { TransferData } from './TransferData'
import { hasText, isSet } from './util'
import styles from './occurrences.module.css'

interface OccurrenceDetailsProps {
  readonly occurrence: PaymentOccurrence
  readonly timeZone: string
  /** The business date of the person, from `useBusinessDate`. */
  readonly today: string
}

function barTone(occurrence: PaymentOccurrence): RowMarkTone | undefined {
  if (occurrence.overdue) {
    return RowMarkTone.DANGER
  }
  return occurrence.status === PaymentStatus.AWAITING_INVOICE ? RowMarkTone.WARNING : undefined
}

function paidText(t: TFunction, language: string, props: OccurrenceDetailsProps): string {
  const { occurrence, timeZone } = props
  const date = isSet(occurrence.paidAt)
    ? formatInstantDay(occurrence.paidAt, timeZone, language)
    : ''
  const auto = occurrence.status === PaymentStatus.AUTO_SETTLED
  return t(auto ? 'payments.occurrences.when.auto' : 'payments.occurrences.when.paid', { date })
}

/** The line beside the amount: days to the due date, or when it was paid, settled or skipped. */
function whenText(t: TFunction, language: string, props: OccurrenceDetailsProps): string {
  const due = props.occurrence.dueDate
  if (isPaid(props.occurrence)) {
    return paidText(t, language, props)
  }
  if (!isSet(due)) {
    const skipped = props.occurrence.status === PaymentStatus.SKIPPED
    return t(skipped ? 'payments.occurrences.when.skippedNoDue' : 'payments.occurrences.when.noDue')
  }
  if (props.occurrence.status === PaymentStatus.SKIPPED) {
    return t('payments.occurrences.when.skipped', { date: formatDay(due, language) })
  }
  return formatDayCount(t, daysUntil(due, props.today))
}

function AmountRow(props: OccurrenceDetailsProps): ReactElement {
  const { t, i18n } = useTranslation()
  const { occurrence } = props
  return (
    <div className={styles.amountRow}>
      <RowMark tone={barTone(occurrence)} />
      <span className={styles.amountBig}>
        <MoneyText amount={occurrence.amount ?? null} currency={occurrence.currency ?? null} />
      </span>
      <span className={styles.when} data-late={occurrence.overdue ? 'true' : undefined}>
        {whenText(t, i18n.language, props)}
      </span>
    </div>
  )
}

interface RowProps {
  readonly label: string
  readonly show?: boolean
  readonly children: ReactNode
}

function Row({ label, show = true, children }: RowProps): ReactElement | null {
  if (!show) {
    return null
  }
  return (
    <div className={styles.dlRow}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function methodOf(occurrence: PaymentOccurrence): string | null {
  const method = occurrence.settledMethod ?? occurrence.chosenMethod ?? occurrence.suggestedMethod
  if (!isSet(method)) {
    return null
  }
  return hasText(method.lastFour) ? `${method.name} ••${method.lastFour}` : method.name
}

function ProviderRows({ occurrence }: { readonly occurrence: PaymentOccurrence }): ReactElement {
  const { t } = useTranslation()
  const provider = occurrence.provider
  const site = safeWebAddress(provider?.url)
  const label = (key: string): string => t(`payments.occurrences.details.${key}`)
  return (
    <>
      <Row label={label('provider')} show={site !== null}>
        <a
          href={site ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.link}
        >
          {site}
        </a>
      </Row>
      <Row label={label('customerNumber')} show={hasText(provider?.customerNumber)}>
        {provider?.customerNumber}
      </Row>
      <Row label={label('login')} show={hasText(provider?.login)}>
        {provider?.login}
      </Row>
      <Row label={label('phone')} show={hasText(provider?.phone)}>
        {provider?.phone}
      </Row>
    </>
  )
}

function TimeRows(props: OccurrenceDetailsProps): ReactElement {
  const { t, i18n } = useTranslation()
  const { occurrence, timeZone } = props
  const label = (key: string): string => t(`payments.occurrences.details.${key}`)
  return (
    <>
      <Row label={label('dueDate')} show={isSet(occurrence.dueDate)}>
        {isSet(occurrence.dueDate) ? formatDay(occurrence.dueDate, i18n.language) : null}
      </Row>
      <Row label={label('reminder')} show={isSet(occurrence.reminderDate)}>
        {isSet(occurrence.reminderDate) ? formatDay(occurrence.reminderDate, i18n.language) : null}
      </Row>
      <Row label={label('paidAt')} show={isPaid(occurrence) && isSet(occurrence.paidAt)}>
        {isSet(occurrence.paidAt)
          ? formatInstant(occurrence.paidAt, timeZone, i18n.language)
          : null}
      </Row>
    </>
  )
}

function OwnRows({ occurrence }: { readonly occurrence: PaymentOccurrence }): ReactElement {
  const { t } = useTranslation()
  const label = (key: string): string => t(`payments.occurrences.details.${key}`)
  const method = methodOf(occurrence)
  return (
    <>
      <Row label={label('method')} show={method !== null}>
        {method}
      </Row>
      <Row label={label('service')} show={isSet(occurrence.service)}>
        {isSet(occurrence.service) ? (
          <Link
            to={PaymentsRoutePath.SERVICE_DETAIL}
            params={{ serviceId: occurrence.service.id }}
            className={styles.link}
          >
            {occurrence.service.title}
          </Link>
        ) : null}
      </Row>
      <Row label={label('tags')} show={occurrence.tags.length > 0}>
        <span className={styles.tags}>
          {occurrence.tags.map((tag) => (
            <TagChip key={tag.id} name={tag.name} />
          ))}
        </span>
      </Row>
      <Row label={label('note')} show={hasText(occurrence.note)}>
        <Text size="sm" className={styles.note}>
          {occurrence.note}
        </Text>
      </Row>
    </>
  )
}

function DetailRows(props: OccurrenceDetailsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <section className={styles.block} aria-labelledby="occurrence-details">
      <h3 id="occurrence-details" className={styles.blockTitle}>
        {t('payments.occurrences.details.title')}
      </h3>
      <dl className={styles.dl}>
        <TimeRows {...props} />
        <OwnRows occurrence={props.occurrence} />
        <ProviderRows occurrence={props.occurrence} />
      </dl>
    </section>
  )
}

/**
 * The content of the details, one screen without tabs: the amount with the days
 * to or after the due date, the transfer data with copy buttons, the details and
 * the place of the attachments. The inspector, the own screen and the sheet share it.
 */
export function OccurrenceDetails(props: OccurrenceDetailsProps): ReactElement {
  return (
    <>
      <AmountRow {...props} />
      <TransferData provider={props.occurrence.provider} />
      <DetailRows {...props} />
      <PaymentAttachments owner={AttachmentOwner.OCCURRENCE} ownerId={props.occurrence.id} />
    </>
  )
}
