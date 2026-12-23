import { Button } from '@mantine/core'
import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../../shared/ui'
import { MoneyTotals } from '../components/MoneyTotals'
import { OutcomeKind, summaryOf } from './queueModel'
import type { QueueState, Summary } from './queueModel'
import styles from './settle.module.css'

interface SessionEndProps {
  readonly state: QueueState
  readonly onBack: () => void
}

const SHOWN = [OutcomeKind.SETTLED, OutcomeKind.SKIPPED, OutcomeKind.REMINDED] as const

function EmptyQueue({ onBack }: { readonly onBack: () => void }): ReactElement {
  const { t } = useTranslation()

  return (
    <EmptyState
      title={t('payments.settle.end.emptyTitle')}
      message={t('payments.settle.end.emptyText')}
    >
      <Button variant="default" onClick={onBack} style={{ alignSelf: 'center' }}>
        {t('payments.settle.end.back')}
      </Button>
    </EmptyState>
  )
}

function SumLines({ summary }: { readonly summary: Summary }): ReactElement {
  const { t } = useTranslation()

  return (
    <dl className={styles.sums} aria-label={t('payments.settle.end.sums')}>
      {SHOWN.filter((kind) => summary[kind].count > 0).map((kind) => (
        <div key={kind} className={styles.sumRow}>
          <dt>{t(`payments.settle.end.${kind}`, { count: summary[kind].count })}</dt>
          <dd>
            <MoneyTotals value={summary[kind].totals} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

function countsLine(t: TFunction, summary: Summary): string {
  const counts = SHOWN.map((kind) =>
    t(`payments.settle.end.${kind}`, { count: summary[kind].count }),
  )
  const elsewhere = summary.elsewhere.count

  return (
    elsewhere > 0 ? [...counts, t('payments.settle.end.elsewhere', { count: elsewhere })] : counts
  ).join(' · ')
}

/** The end of a session: what was settled, skipped and reminded, with the sums per currency. */
export function SessionEnd({ state, onBack }: SessionEndProps): ReactElement {
  const { t } = useTranslation()
  const summary = summaryOf(state)

  if (state.total === 0) {
    return <EmptyQueue onBack={onBack} />
  }

  return (
    <section className={styles.card}>
      <div className={styles.done}>
        <h2>{t('payments.settle.end.title')}</h2>
        <p>{countsLine(t, summary)}</p>
        <SumLines summary={summary} />
        <Button onClick={onBack}>{t('payments.settle.end.back')}</Button>
      </div>
    </section>
  )
}
