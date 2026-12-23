import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { SettleMode } from '../../../shared/api/generated/enums'
import type { PaymentMonthProjectionBody } from '../../../shared/api/generated/types'
import {
  DataCell,
  DataGroupHeader,
  DataRow,
  DataRowName,
  DataTable,
  TagChip,
} from '../../../shared/ui'
import { MoneyText } from '../components/MoneyText'
import { MoneyTotals } from '../components/MoneyTotals'
import { formatDayCount } from '../format/days'
import {
  columnsOf,
  KEY_AMOUNT,
  KEY_LEFT,
  KEY_MENU,
  KEY_METHOD,
  KEY_NAME,
  KEY_WHEN,
} from './columns'
import { methodLabel } from '../format/methodLabel'
import { shortDate } from '../services/format'
import { groupSums } from './groups'
import styles from './dashboard.module.css'

interface PlannedGroup {
  readonly key: string
  readonly date: string | null
  readonly days: number | null
  readonly items: readonly PaymentMonthProjectionBody[]
}

function plannedGroups(items: readonly PaymentMonthProjectionBody[]): PlannedGroup[] {
  const dated = new Map<string, PaymentMonthProjectionBody[]>()
  const afterInvoice: PaymentMonthProjectionBody[] = []

  for (const item of [...items].sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))) {
    if (item.dueDate === null || item.dueDate === undefined) {
      afterInvoice.push(item)
    } else {
      dated.set(item.dueDate, [...(dated.get(item.dueDate) ?? []), item])
    }
  }

  const afterGroup =
    afterInvoice.length === 0
      ? []
      : [{ key: 'after-invoice', date: null, days: null, items: afterInvoice }]

  return [
    ...[...dated].map(([date, group]) => ({
      key: date,
      date,
      days: group[0]?.dueInDays ?? null,
      items: group,
    })),
    ...afterGroup,
  ]
}

function groupTitle(t: TFunction, language: string, today: string, group: PlannedGroup): string {
  const count = t('payments.dashboard.group.count', { count: group.items.length })

  if (group.date === null) {
    return `${t('payments.dashboard.group.afterInvoice')} · ${count}`
  }

  return [
    shortDate(group.date, language, today),
    group.days === null ? null : formatDayCount(t, group.days),
    count,
  ]
    .filter((part) => part !== null)
    .join(' · ')
}

function PlannedSums({
  items,
}: {
  readonly items: readonly PaymentMonthProjectionBody[]
}): ReactElement {
  const { t } = useTranslation()
  const sums = groupSums(items)

  return sums.totals.length === 0 ? (
    <span>{t('payments.dashboard.group.noAmount')}</span>
  ) : (
    <MoneyTotals value={sums} />
  )
}

function PlannedRow({ item }: { readonly item: PaymentMonthProjectionBody }): ReactElement {
  const { t } = useTranslation()

  return (
    <DataRow>
      <DataCell column={KEY_NAME}>
        <DataRowName
          title={<span className={styles.plannedTitle}>{item.service.title}</span>}
          labels={
            <span className={styles.tags}>
              {item.tags.map((tag) => (
                <TagChip key={tag.id} name={tag.name} />
              ))}
            </span>
          }
        />
      </DataCell>
      <DataCell column={KEY_LEFT} />
      <DataCell column={KEY_WHEN} />
      <DataCell column={KEY_METHOD}>
        {item.method === null || item.method === undefined ? null : methodLabel(t, item.method)}
        {item.serviceSettleMode === SettleMode.AUTO ? (
          <span className={styles.muted}> {t('payments.dashboard.row.auto')}</span>
        ) : null}
      </DataCell>
      <DataCell column={KEY_AMOUNT}>
        <MoneyText amount={item.amount ?? null} currency={item.currency ?? null} />
      </DataCell>
      <DataCell column={KEY_MENU} />
    </DataRow>
  )
}

/**
 * The projections of a month that is not generated yet, as a preview: they are
 * no payments, so a title is plain text, there is no link and no action.
 */
export function DashboardPlanned({
  items,
  today,
}: {
  readonly items: readonly PaymentMonthProjectionBody[]
  readonly today: string
}): ReactElement {
  const { t, i18n } = useTranslation()

  return (
    <>
      <div className={styles.note} role="note">
        {t('payments.dashboard.planned.note')}
      </div>
      <div className={styles.planned}>
        <DataTable label={t('payments.dashboard.planned.label')} columns={columnsOf(t)}>
          {plannedGroups(items).map((group) => [
            <DataGroupHeader
              key={group.key}
              title={groupTitle(t, i18n.language, today, group)}
              meta={<PlannedSums items={group.items} />}
            />,
            ...group.items.map((item) => (
              <PlannedRow key={`${item.service.id}-${item.period}`} item={item} />
            )),
          ])}
        </DataTable>
      </div>
    </>
  )
}
