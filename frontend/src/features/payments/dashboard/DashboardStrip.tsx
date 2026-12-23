import { Progress } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMonthResponse } from '../../../shared/api/generated/types'
import { TotalAmount } from '../components/TotalAmount'
import { formatMoney } from '../format/money'
import { monthTitle } from '../format/months'
import styles from './dashboard.module.css'

const PERCENT = 100

interface StripProps {
  readonly data: PaymentMonthResponse
}

function ToPay({ owed }: { readonly owed: PaymentMonthResponse['owed'] }): ReactElement {
  const { t } = useTranslation()
  const shown = owed.currencies.filter((entry) => entry.toPay.hasData)

  return (
    <div className={styles.tile}>
      <span className={styles.caption}>{t('payments.dashboard.strip.owed')}</span>
      {shown.length === 0 ? (
        <span className={styles.sums}>{t('payments.dashboard.strip.nothingOwed')}</span>
      ) : (
        <div className={styles.sums}>
          {shown.map((entry) => (
            <TotalAmount
              key={entry.currency ?? 'none'}
              total={entry.toPay}
              currency={entry.currency}
            />
          ))}
        </div>
      )}
      {owed.overdueCount > 0 ? (
        <span className={styles.warn}>
          {t('payments.dashboard.strip.overdue', { count: owed.overdueCount })}
        </span>
      ) : null}
    </div>
  )
}

function Awaiting({ owed }: { readonly owed: PaymentMonthResponse['owed'] }): ReactElement | null {
  const { t } = useTranslation()

  if (owed.awaitingCount === 0) {
    return null
  }

  const known = owed.currencies.filter((entry) => entry.awaitingInvoice.knownCount > 0)

  return (
    <span className={styles.caption}>
      {t('payments.dashboard.strip.awaiting', { count: owed.awaitingCount })}
      {known.length === 0 ? (
        <> ({t('payments.dashboard.strip.noAmount')})</>
      ) : (
        <>
          {' '}
          {known.map((entry) => (
            <TotalAmount
              key={entry.currency ?? 'none'}
              total={entry.awaitingInvoice}
              currency={entry.currency}
            />
          ))}
        </>
      )}
    </span>
  )
}

function MonthProgress({ data }: StripProps): ReactElement {
  const { t, i18n } = useTranslation()
  const { settled, total } = data.progress

  return (
    <div className={styles.tile}>
      <span className={styles.caption}>{t('payments.dashboard.strip.progress')}</span>
      {total === 0 ? (
        <span className={styles.caption}>
          {t('payments.dashboard.strip.noPayments', {
            month: monthTitle(data.month, i18n.language),
          })}
        </span>
      ) : (
        <>
          <Progress
            value={(settled / total) * PERCENT}
            aria-label={t('payments.dashboard.strip.progress')}
          />
          <span>{t('payments.dashboard.strip.settled', { settled, total })}</span>
        </>
      )}
      <Awaiting owed={data.owed} />
    </div>
  )
}

function Average({ data }: StripProps): ReactElement {
  const { t, i18n } = useTranslation()
  const items = data.averageMonthlyCost

  return (
    <div className={styles.tile}>
      <span className={styles.caption}>{t('payments.dashboard.strip.average')}</span>
      {items.length === 0 ? (
        <span className={styles.caption}>{t('payments.dashboard.total.noData')}</span>
      ) : (
        <div className={`${styles.sums ?? ''} ${styles.small ?? ''}`}>
          {items.map((item) => (
            <span key={item.currency}>
              {formatMoney(item.amount, item.currency, i18n.language)}
            </span>
          ))}
        </div>
      )}
      <span className={styles.caption}>{t('payments.dashboard.strip.averageNote')}</span>
    </div>
  )
}

/** The one summary strip: to pay now, the progress of the month and the average monthly cost. */
export function DashboardStrip({ data }: StripProps): ReactElement {
  return (
    <section className={styles.strip}>
      <ToPay owed={data.owed} />
      <MonthProgress data={data} />
      <Average data={data} />
    </section>
  )
}
