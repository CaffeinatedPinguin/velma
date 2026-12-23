import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { RowMark, RowMarkTone } from '../../../shared/ui'
import { MoneyText } from '../components/MoneyText'
import { formatDayCount } from '../format/days'
import { shortDate } from '../services/format'
import type { QueueItem, QueueState } from './queueModel'
import styles from './settle.module.css'

interface SettleQueueProps {
  readonly state: QueueState
  readonly today: string
  readonly onJump: (id: string) => void
}

/** The header a run of items shares: "Po terminie" or the due date with its days. */
function groupKey(item: QueueItem): string {
  return item.overdue || item.dueDate === null ? 'overdue' : item.dueDate
}

function Header({
  item,
  today,
}: {
  readonly item: QueueItem
  readonly today: string
}): ReactElement {
  const { t, i18n } = useTranslation()
  const late = groupKey(item) === 'overdue'
  const text =
    late || item.dueDate === null || item.dueInDays === null
      ? t('payments.settle.queue.overdue')
      : t('payments.settle.queue.day', {
          date: shortDate(item.dueDate, i18n.language, today),
          days: formatDayCount(t, item.dueInDays),
        })

  return (
    <li className={styles.dayHead} data-late={late ? 'true' : undefined}>
      <span>{text}</span>
    </li>
  )
}

function Row(props: {
  readonly item: QueueItem
  readonly current: boolean
  readonly onJump: (id: string) => void
}): ReactElement {
  const { t } = useTranslation()
  const { item } = props

  return (
    <li>
      <button
        type="button"
        className={styles.queueRow}
        aria-current={props.current ? 'step' : undefined}
        aria-label={t('payments.settle.queue.jump', { title: item.title })}
        onClick={() => {
          props.onJump(item.id)
        }}
      >
        <RowMark tone={item.overdue ? RowMarkTone.DANGER : undefined} />
        <span className={styles.queueTitle}>{item.title}</span>
        <MoneyText amount={item.amount} currency={item.currency} />
      </button>
    </li>
  )
}

/** The open items in queue order, with a header where the due date changes; any row opens its step. */
export function SettleQueue({ state, today, onJump }: SettleQueueProps): ReactElement {
  const { t } = useTranslation()
  const items = state.remaining.flatMap((id) => {
    const item = state.items[id]

    return item === undefined ? [] : [item]
  })

  return (
    <section className={styles.card} aria-label={t('payments.settle.queue.title')}>
      <div className={styles.cardHeader}>
        <span>{t('payments.settle.queue.title')}</span>
        <span>{items.length}</span>
      </div>
      <ul className={styles.queueList}>
        {items.map((item, index) => {
          const previous = items[index - 1]
          const heads = previous === undefined || groupKey(previous) !== groupKey(item)

          return (
            <ListEntry key={item.id} head={heads} item={item} today={today}>
              <Row item={item} current={item.id === state.current} onJump={onJump} />
            </ListEntry>
          )
        })}
      </ul>
    </section>
  )
}

function ListEntry(props: {
  readonly head: boolean
  readonly item: QueueItem
  readonly today: string
  readonly children: ReactElement
}): ReactElement {
  return (
    <>
      {props.head ? <Header item={props.item} today={props.today} /> : null}
      {props.children}
    </>
  )
}
