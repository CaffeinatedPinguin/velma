import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatMoney } from '../format/money'
import type { MoneyAmount } from '../format/money'
import styles from './money.module.css'

interface MoneyTextProps {
  readonly amount: MoneyAmount
  /** Null when the occurrence or service has no currency yet. */
  readonly currency: string | null
}

/** An amount with its currency; an unknown amount is a muted text, never 0. */
export function MoneyText({ amount, currency }: MoneyTextProps): ReactElement {
  const { t, i18n } = useTranslation()
  const text = currency === null ? null : formatMoney(amount, currency, i18n.language)

  if (text === null) {
    return <span className={styles.unknown}>{t('payments.shared.amountUnknown')}</span>
  }

  return <span className={styles.amount}>{text}</span>
}
