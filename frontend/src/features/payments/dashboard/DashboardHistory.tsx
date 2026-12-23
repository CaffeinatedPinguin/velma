import { Anchor } from '@mantine/core'
import { Link } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMonthResponse } from '../../../shared/api/generated/types'
import { TotalAmount } from '../components/TotalAmount'
import { monthName } from '../format/months'
import { PaymentsRoutePath } from '../model'
import styles from './dashboard.module.css'

/** The three settled sums before the month, newest first, with the way to the statistics. */
export function DashboardHistory({
  history,
}: {
  readonly history: PaymentMonthResponse['history']
}): ReactElement {
  const { t, i18n } = useTranslation()

  return (
    <section className={styles.historyCard} aria-label={t('payments.dashboard.history.title')}>
      <div className={styles.historyHead}>
        <span>{t('payments.dashboard.history.title')}</span>
        <Anchor component={Link} to={PaymentsRoutePath.STATISTICS} size="sm">
          {t('payments.dashboard.history.all')}
        </Anchor>
      </div>
      <div className={styles.history}>
        {history.map((entry) => (
          <div key={entry.month} className={styles.tile}>
            <span className={styles.caption}>{monthName(entry.month, i18n.language)}</span>
            {entry.currencies.length === 0 ? (
              <span className={styles.caption}>{t('payments.dashboard.total.noData')}</span>
            ) : (
              entry.currencies.map((item) => (
                <b key={item.currency ?? 'none'}>
                  <TotalAmount total={item.settled} currency={item.currency} />
                </b>
              ))
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
