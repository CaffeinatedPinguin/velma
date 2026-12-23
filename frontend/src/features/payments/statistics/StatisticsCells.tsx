import { VisuallyHidden } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type {
  PaymentAmountTotalBody,
  PaymentStatisticsRowBody,
} from '../../../shared/api/generated/types'
import { serviceHref } from '../model'
import { Link } from '@tanstack/react-router'
import { TagChip } from '../../../shared/ui'
import styles from './statistics.module.css'

const DECIMALS = 2

interface CellProps {
  readonly total: PaymentAmountTotalBody
  /** Skipped payments of the month; they are no amount. */
  readonly skipped?: number
}

/**
 * One amount of the table, without the currency (the caption names it). Nothing
 * is a dash, only unknown amounts a question mark, a skipped month "pom.", and a
 * sum that misses unknown amounts carries the shared mark.
 */
export function AmountCell({ total, skipped = 0 }: CellProps): ReactElement {
  const { t, i18n } = useTranslation()

  if (!total.hasData) {
    return skipped > 0 ? (
      <span className={styles.skipped} title={t('payments.statistics.skipped', { count: skipped })}>
        {t('payments.statistics.skippedShort')}
        <VisuallyHidden>{t('payments.statistics.skipped', { count: skipped })}</VisuallyHidden>
      </span>
    ) : (
      <span className={styles.empty}>
        <span aria-hidden>—</span>
        <VisuallyHidden>{t('payments.statistics.none')}</VisuallyHidden>
      </span>
    )
  }

  if (total.knownCount === 0) {
    return <span className={styles.unknown}>{t('payments.shared.amountUnknown')}</span>
  }

  const number = new Intl.NumberFormat(i18n.language, {
    minimumFractionDigits: DECIMALS,
    maximumFractionDigits: DECIMALS,
  }).format(total.known)

  return (
    <>
      {number}
      {total.incomplete ? (
        <span className={styles.unknown} title={t('payments.shared.incompleteSum')}>
          <span aria-hidden>{t('payments.shared.incompleteMark')}</span>
          <VisuallyHidden>{t('payments.shared.incompleteSum')}</VisuallyHidden>
        </span>
      ) : null}
    </>
  )
}

/** The name of a row: the service as a link, or the one-off payments, with an ended mark. */
export function RowName({ row }: { readonly row: PaymentStatisticsRowBody }): ReactElement {
  const { t } = useTranslation()
  const service = row.service

  return (
    <>
      {service === null || service === undefined ? (
        <span>{t('payments.statistics.oneOff')}</span>
      ) : (
        <Link to={serviceHref(service.id)} className={styles.title}>
          {service.title}
        </Link>
      )}
      <span className={styles.labels}>
        {service === null || service === undefined ? (
          <TagChip name={t('payments.statistics.withoutService')} />
        ) : null}
        {row.ended ? <TagChip name={t('payments.statistics.ended')} /> : null}
      </span>
    </>
  )
}
