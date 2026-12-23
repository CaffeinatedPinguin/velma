import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { ProviderBody } from '../../../shared/api/generated/types'
import { CopyValueButton } from '../../../shared/ui'
import styles from './occurrences.module.css'

interface TransferDataProps {
  readonly provider: ProviderBody | null | undefined
}

interface Line {
  readonly key: string
  readonly label: string
  readonly value: string
}

function present(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && value.trim() !== ''
}

/**
 * The transfer data of a provider: recipient, account number (IBAN) and transfer
 * title, each with a copy button. Nothing is drawn without at least one value.
 */
export function TransferData({ provider }: TransferDataProps): ReactElement | null {
  const { t } = useTranslation()
  const lines: Line[] = []
  const candidates = [
    ['recipient', provider?.recipient],
    ['account', provider?.accountNumber],
    ['transferTitle', provider?.transferTitle],
  ] as const

  for (const [key, value] of candidates) {
    if (present(value)) {
      lines.push({ key, label: t(`payments.occurrences.transfer.${key}`), value })
    }
  }

  if (lines.length === 0) {
    return null
  }

  return (
    <section className={styles.block} aria-labelledby="occurrence-transfer">
      <h3 id="occurrence-transfer" className={styles.blockTitle}>
        {t('payments.occurrences.transfer.title')}
      </h3>
      <dl className={styles.dl}>
        {lines.map((line) => (
          <div key={line.key} className={styles.dlRow}>
            <dt>{line.label}</dt>
            <dd>
              <span className={styles.copyValue}>{line.value}</span>
              <CopyValueButton value={line.value} what={line.label} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
