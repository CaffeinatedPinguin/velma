import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentServiceItemResponse } from '../../../shared/api/generated/types'
import { DataCell, DataRow, DataTable, TagChip } from '../../../shared/ui'
import type { DataColumn } from '../../../shared/ui'
import { MoneyText } from '../components/MoneyText'
import { methodLabel, nextDueText, rhythmText, shortDate } from './format'
import { isEnded } from './model'
import styles from './services.module.css'

const KEY_NAME = 'name'
const KEY_TYPE = 'type'
const KEY_RHYTHM = 'rhythm'
const KEY_NEXT = 'next'
const KEY_METHOD = 'method'
const KEY_AMOUNT = 'amount'

/** The columns of the mockup; the name, the next date and the amount stay in a narrow container. */
function columnsOf(t: TFunction): readonly DataColumn[] {
  return [
    {
      key: KEY_NAME,
      header: t('payments.services.table.name'),
      width: 'minmax(0, 1fr)',
      keep: true,
    },
    { key: KEY_TYPE, header: t('payments.services.table.type'), width: '7.5rem' },
    { key: KEY_RHYTHM, header: t('payments.services.table.rhythm'), width: '9rem' },
    { key: KEY_NEXT, header: t('payments.services.table.next'), width: '11rem', keep: true },
    { key: KEY_METHOD, header: t('payments.services.table.method'), width: '9rem' },
    {
      key: KEY_AMOUNT,
      header: t('payments.services.table.amount'),
      width: '8rem',
      align: 'end',
      keep: true,
    },
  ]
}

interface RowProps {
  readonly service: PaymentServiceItemResponse
  readonly today: string
  readonly selected: boolean
  readonly onOpen: (service: PaymentServiceItemResponse) => void
}

/** "zakończona 31 paź" for an ended service, else the days to the next date. */
function nextText(
  t: TFunction,
  language: string,
  service: PaymentServiceItemResponse,
  today: string,
): string {
  if (isEnded(service.state)) {
    const end = service.endDate
    return end === null || end === undefined
      ? t('payments.services.ended')
      : t('payments.services.endedOn', { date: shortDate(end, language, today) })
  }
  const next = { date: service.nextDueDate, variant: service.schedule.variant }
  return nextDueText(t, next, language, today) ?? ''
}

function NameCell({ service, onOpen }: Pick<RowProps, 'service' | 'onOpen'>): ReactElement {
  const { t } = useTranslation()
  const method =
    service.method === null || service.method === undefined ? null : methodLabel(t, service.method)
  return (
    <span className={styles.nameBlock}>
      <span className={styles.nameLine}>
        <button
          type="button"
          className={styles.link}
          onClick={() => {
            onOpen(service)
          }}
        >
          {service.title}
        </button>
        <span className={styles.tags}>
          {service.tags.map((tag) => (
            <TagChip key={tag.id} name={tag.name} />
          ))}
        </span>
      </span>
      <span className={styles.narrowSub}>
        <span>{t(`payments.services.type.${service.type}`)}</span>
        <span>{rhythmText(t, service.schedule)}</span>
        {method === null ? null : <span>{method}</span>}
      </span>
    </span>
  )
}

function ServiceRow({ service, today, selected, onOpen }: RowProps): ReactElement {
  const { t, i18n } = useTranslation()
  const ended = isEnded(service.state)
  return (
    <DataRow selected={selected}>
      <DataCell column={KEY_NAME}>
        <NameCell service={service} onOpen={onOpen} />
      </DataCell>
      <DataCell column={KEY_TYPE}>{t(`payments.services.type.${service.type}`)}</DataCell>
      <DataCell column={KEY_RHYTHM}>{rhythmText(t, service.schedule)}</DataCell>
      <DataCell column={KEY_NEXT}>
        <span className={ended ? styles.ended : undefined}>
          {nextText(t, i18n.language, service, today)}
        </span>
      </DataCell>
      <DataCell column={KEY_METHOD}>
        {service.method === null || service.method === undefined
          ? ''
          : methodLabel(t, service.method)}
      </DataCell>
      <DataCell column={KEY_AMOUNT}>
        <MoneyText amount={service.defaultAmount ?? null} currency={service.currency ?? null} />
      </DataCell>
    </DataRow>
  )
}

interface TableProps {
  readonly services: readonly PaymentServiceItemResponse[]
  readonly today: string
  readonly selectedId: string | null
  readonly onOpen: (service: PaymentServiceItemResponse) => void
}

export function ServicesTable({ services, today, selectedId, onOpen }: TableProps): ReactElement {
  const { t } = useTranslation()
  return (
    <DataTable label={t('payments.services.table.label')} columns={columnsOf(t)}>
      {services.map((service) => (
        <ServiceRow
          key={service.id}
          service={service}
          today={today}
          selected={service.id === selectedId}
          onOpen={onOpen}
        />
      ))}
    </DataTable>
  )
}
