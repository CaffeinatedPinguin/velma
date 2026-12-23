import { VisuallyHidden } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentAmountTotalBody } from '../../../shared/api/generated/types'
import { formatMoney } from '../format/money'
import styles from './money.module.css'

interface TotalAmountProps {
  readonly total: PaymentAmountTotalBody
  readonly currency: string | null | undefined
}

/**
 * A sum the server computed, in one currency. Four states look different: no
 * data, only unknown amounts, a known sum (zero included), and a known sum that
 * misses unknown amounts, which carries a mark and a sentence for a screen reader.
 */
export function TotalAmount({ total, currency }: TotalAmountProps): ReactElement {
  const { t, i18n } = useTranslation()

  if (!total.hasData) {
    return <span className={styles.unknown}>{t('payments.dashboard.total.noData')}</span>
  }

  const text =
    total.knownCount === 0 || currency === null || currency === undefined
      ? null
      : formatMoney(total.known, currency, i18n.language)

  if (text === null) {
    return <span className={styles.unknown}>{t('payments.shared.amountUnknown')}</span>
  }

  return (
    <span className={styles.amount}>
      {text}
      {total.incomplete ? (
        <span className={styles.incomplete} title={t('payments.shared.incompleteSum')}>
          <span aria-hidden>{t('payments.shared.incompleteMark')}</span>
          <VisuallyHidden>{t('payments.shared.incompleteSum')}</VisuallyHidden>
        </span>
      ) : null}
    </span>
  )
}
