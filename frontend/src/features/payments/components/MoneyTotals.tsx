import { VisuallyHidden } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatMoney } from '../format/money'
import type { MoneyTotals as MoneyTotalsValue } from '../format/money'
import styles from './money.module.css'

interface MoneyTotalsProps {
  readonly value: MoneyTotalsValue
}

/**
 * The sums of a group, one per currency (`320,00 zł · 12,00 €`). A sum with an
 * unknown amount in it carries a visible mark and a sentence for a screen reader.
 */
export function MoneyTotals({ value }: MoneyTotalsProps): ReactElement {
  const { t, i18n } = useTranslation()

  if (value.totals.length === 0) {
    return <span className={styles.unknown}>{t('payments.shared.noAmounts')}</span>
  }

  return (
    <span className={styles.totals}>
      {value.totals.map((total) => (
        <span key={total.currency} className={styles.amount}>
          {formatMoney(total.amount, total.currency, i18n.language)}
          {total.incomplete ? (
            <span className={styles.incomplete} title={t('payments.shared.incompleteSum')}>
              <span aria-hidden>{t('payments.shared.incompleteMark')}</span>
              <VisuallyHidden>{t('payments.shared.incompleteSum')}</VisuallyHidden>
            </span>
          ) : null}
        </span>
      ))}
    </span>
  )
}
