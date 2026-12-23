import { Text } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { RowMark, RowMarkTone, TagChip } from '../../../shared/ui'
import { MoneyText } from '../components/MoneyText'
import { daysUntil, formatDayCount } from '../format/days'
import { PaymentsRoutePath } from '../model'
import { formatDay, formatInstant, formatInstantDay } from './moments'
import { safeProviderUrl } from './providerUrl'
import { AttachmentsSlot } from './slots'
import { PaymentStatus } from '../../../shared/api/generated/enums'
import type { PaymentOccurrence } from './state'
import { TransferData } from './TransferData'
import styles from './occurrences.module.css'

interface OccurrenceDetailsProps {
  readonly occurrence: PaymentOccurrence
  readonly timeZone: string
  /** The business date of the person, from `useBusinessDate`. */
  readonly today: string
}

function present(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && value.trim() !== ''
}

function barTone(occurrence: PaymentOccurrence): RowMarkTone | undefined {
  if (occurrence.overdue) {
    return RowMarkTone.DANGER
  }
  return occurrence.status === PaymentStatus.AWAITING_INVOICE ? RowMarkTone.WARNING : undefined
}

/** The line beside the amount: days to the due date, or when it was paid, settled or skipped. */
function whenText(
  t: ReturnType<typeof useTranslation>['t'],
  language: string,
  { occurrence, timeZone, today }: OccurrenceDetailsProps,
): string {
  const due = occurrence.dueDate
  switch (occurrence.status) {
    case PaymentStatus.EXPECTED:
      return due == null ? t('payments.occurrences.when.noDue') : formatDayCount(t, daysUntil(due, today))
    case PaymentStatus.AWAITING_INVOICE:
      return t('payments.occurrences.when.noDue')
    case PaymentStatus.PAID_MANUAL:
    case PaymentStatus.AUTO_SETTLED: {
      const date =
        occurrence.paidAt == null ? '' : formatInstantDay(occurrence.paidAt, timeZone, language)
      return t(
        occurrence.status === PaymentStatus.AUTO_SETTLED
          ? 'payments.occurrences.when.auto'
          : 'payments.occurrences.when.paid',
        { date },
      )
    }
    case PaymentStatus.SKIPPED:
      return due == null
        ? t('payments.occurrences.when.skippedNoDue')
        : t('payments.occurrences.when.skipped', { date: formatDay(due, language) })
  }
}

function AmountRow(props: OccurrenceDetailsProps): ReactElement {
  const { t, i18n } = useTranslation()
  const { occurrence } = props
  const late = occurrence.overdue
  return (
    <div className={styles.amountRow}>
      <RowMark tone={barTone(occurrence)} />
      <span className={styles.amountBig}>
        <MoneyText amount={occurrence.amount ?? null} currency={occurrence.currency ?? null} />
      </span>
      <span className={styles.when} data-late={late ? 'true' : undefined}>
        {whenText(t, i18n.language, props)}
      </span>
    </div>
  )
}

function Row({ label, children }: { readonly label: string; readonly children: ReactNode }): ReactElement {
  return (
    <div className={styles.dlRow}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function ProviderSite({ url }: { readonly url: string | null | undefined }): ReactElement | null {
  const { t } = useTranslation()
  const safe = safeProviderUrl(url)
  if (safe === null) {
    return null
  }
  return (
    <Row label={t('payments.occurrences.details.provider')}>
      <a href={safe} target="_blank" rel="noopener noreferrer" className={styles.link}>
        {safe}
      </a>
    </Row>
  )
}

function methodOf(occurrence: PaymentOccurrence): string | null {
  const method = occurrence.settledMethod ?? occurrence.chosenMethod ?? occurrence.suggestedMethod
  if (method == null) {
    return null
  }
  const digits = method.lastFour ?? ''
  return digits === '' ? method.name : `${method.name} ••${digits}`
}

function DetailRows(props: OccurrenceDetailsProps): ReactElement {
  const { t, i18n } = useTranslation()
  const { occurrence, timeZone } = props
  const provider = occurrence.provider
  const method = methodOf(occurrence)
  const paid =
    occurrence.paidAt != null &&
    (occurrence.status === PaymentStatus.PAID_MANUAL ||
      occurrence.status === PaymentStatus.AUTO_SETTLED)
  return (
    <section className={styles.block} aria-labelledby="occurrence-details">
      <h3 id="occurrence-details" className={styles.blockTitle}>
        {t('payments.occurrences.details.title')}
      </h3>
      <dl className={styles.dl}>
        {occurrence.dueDate == null ? null : (
          <Row label={t('payments.occurrences.details.dueDate')}>
            {formatDay(occurrence.dueDate, i18n.language)}
          </Row>
        )}
        {paid && occurrence.paidAt != null ? (
          <Row label={t('payments.occurrences.details.paidAt')}>
            {formatInstant(occurrence.paidAt, timeZone, i18n.language)}
          </Row>
        ) : null}
        {method === null ? null : <Row label={t('payments.occurrences.details.method')}>{method}</Row>}
        {occurrence.service == null ? null : (
          <Row label={t('payments.occurrences.details.service')}>
            <Link
              to={PaymentsRoutePath.SERVICE_DETAIL}
              params={{ serviceId: occurrence.service.id }}
              className={styles.link}
            >
              {occurrence.service.title}
            </Link>
          </Row>
        )}
        <ProviderSite url={provider?.url} />
        {present(provider?.customerNumber) ? (
          <Row label={t('payments.occurrences.details.customerNumber')}>{provider.customerNumber}</Row>
        ) : null}
        {present(provider?.login) ? (
          <Row label={t('payments.occurrences.details.login')}>{provider.login}</Row>
        ) : null}
        {present(provider?.phone) ? (
          <Row label={t('payments.occurrences.details.phone')}>{provider.phone}</Row>
        ) : null}
        {occurrence.tags.length === 0 ? null : (
          <Row label={t('payments.occurrences.details.tags')}>
            <span className={styles.tags}>
              {occurrence.tags.map((tag) => (
                <TagChip key={tag.id} name={tag.name} />
              ))}
            </span>
          </Row>
        )}
        {present(occurrence.note) ? (
          <Row label={t('payments.occurrences.details.note')}>
            <Text size="sm" className={styles.note}>
              {occurrence.note}
            </Text>
          </Row>
        ) : null}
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
      <AttachmentsSlot occurrenceId={props.occurrence.id} />
    </>
  )
}
