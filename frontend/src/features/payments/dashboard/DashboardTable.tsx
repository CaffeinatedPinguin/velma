import { Button } from '@mantine/core'
import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { OccurrenceBucket, SettleMode } from '../../../shared/api/generated/enums'
import type { PaymentMonthRowBody } from '../../../shared/api/generated/types'
import {
  DataCell,
  DataGroupHeader,
  DataRow,
  DataRowName,
  DataRowTitle,
  DataTable,
  RowMarkTone,
  TagChip,
} from '../../../shared/ui'
import type { DataColumn } from '../../../shared/ui'
import { MoneyText } from '../components/MoneyText'
import { MoneyTotals } from '../components/MoneyTotals'
import { formatDayCount } from '../format/days'
import { monthTitle } from '../format/months'
import { methodLabel } from '../format/methodLabel'
import { shortDate } from '../services/format'
import { GroupKind, groupSums } from './groups'
import type { RowGroup } from './groups'
import styles from './dashboard.module.css'

const KEY_NAME = 'name'
const KEY_LEFT = 'left'
const KEY_WHEN = 'when'
const KEY_METHOD = 'method'
const KEY_AMOUNT = 'amount'

export function columnsOf(t: TFunction): readonly DataColumn[] {
  return [
    {
      key: KEY_NAME,
      header: t('payments.dashboard.table.name'),
      width: 'minmax(0, 1fr)',
      keep: true,
    },
    { key: KEY_LEFT, header: t('payments.dashboard.table.left'), width: '9.5rem' },
    { key: KEY_WHEN, header: t('payments.dashboard.table.when'), width: '6.5rem' },
    { key: KEY_METHOD, header: t('payments.dashboard.table.method'), width: '9rem' },
    {
      key: KEY_AMOUNT,
      header: t('payments.dashboard.table.amount'),
      width: '12rem',
      align: 'end',
      keep: true,
    },
  ]
}

interface RowTexts {
  readonly left: string | null
  readonly when: string | null
  readonly method: string | null
}

function whenOf(
  t: TFunction,
  language: string,
  today: string,
  row: PaymentMonthRowBody,
): string | null {
  if (row.undated) {
    return t('payments.dashboard.row.undated')
  }
  if (row.bucket === OccurrenceBucket.AWAITING_INVOICE) {
    return null
  }
  const showsDate =
    row.bucket === OccurrenceBucket.OVERDUE ||
    row.bucket === OccurrenceBucket.SETTLED ||
    row.bucket === OccurrenceBucket.SKIPPED
  if (!showsDate) {
    return null
  }
  const date = row.dueDate ?? row.paidAt?.slice(0, 'YYYY-MM-DD'.length) ?? null
  return date === null ? null : shortDate(date, language, today)
}

function textsOf(
  t: TFunction,
  language: string,
  today: string,
  row: PaymentMonthRowBody,
): RowTexts {
  return {
    left:
      row.bucket === OccurrenceBucket.OVERDUE &&
      row.dueInDays !== null &&
      row.dueInDays !== undefined
        ? formatDayCount(t, row.dueInDays)
        : null,
    when: whenOf(t, language, today, row),
    method: row.method === null || row.method === undefined ? null : methodLabel(t, row.method),
  }
}

interface RowProps {
  readonly row: PaymentMonthRowBody
  readonly today: string
  readonly selected: boolean
  readonly onOpen: (row: PaymentMonthRowBody) => void
  readonly onFill: (row: PaymentMonthRowBody) => void
}

function MethodCell({
  row,
  text,
}: {
  readonly row: PaymentMonthRowBody
  readonly text: string | null
}): ReactElement {
  const { t } = useTranslation()
  return (
    <>
      {text}
      {row.serviceSettleMode === SettleMode.AUTO ? (
        <span className={styles.muted}> {t('payments.dashboard.row.auto')}</span>
      ) : null}
    </>
  )
}

function PaymentRow({ row, today, selected, onOpen, onFill }: RowProps): ReactElement {
  const { t, i18n } = useTranslation()
  const texts = textsOf(t, i18n.language, today, row)
  const overdue = row.bucket === OccurrenceBucket.OVERDUE
  const awaiting = row.bucket === OccurrenceBucket.AWAITING_INVOICE
  return (
    <DataRow mark={overdue ? RowMarkTone.DANGER : undefined} selected={selected}>
      <DataCell column={KEY_NAME}>
        <DataRowName
          title={
            <DataRowTitle
              onClick={() => {
                onOpen(row)
              }}
            >
              {row.title}
            </DataRowTitle>
          }
          labels={
            <span className={styles.tags}>
              {row.tags.map((tag) => (
                <TagChip key={tag.id} name={tag.name} />
              ))}
              {row.carried && row.month !== null && row.month !== undefined ? (
                <span className={styles.muted}>
                  {t('payments.dashboard.row.carried', {
                    month: monthTitle(row.month, i18n.language),
                  })}
                </span>
              ) : null}
            </span>
          }
          narrow={
            <>
              {texts.left === null ? null : <span className={styles.late}>{texts.left}</span>}
              {texts.when === null ? null : <span>{texts.when}</span>}
              {texts.method === null ? null : <span>{texts.method}</span>}
            </>
          }
        />
      </DataCell>
      <DataCell column={KEY_LEFT}>
        {texts.left === null ? null : <span className={styles.late}>{texts.left}</span>}
      </DataCell>
      <DataCell column={KEY_WHEN}>{texts.when}</DataCell>
      <DataCell column={KEY_METHOD}>
        <MethodCell row={row} text={texts.method} />
      </DataCell>
      <DataCell column={KEY_AMOUNT}>
        <span className={styles.endCell}>
          {awaiting ? (
            <Button
              variant="default"
              size="compact-sm"
              className={styles.fill}
              aria-label={t('payments.dashboard.row.fillFor', { title: row.title })}
              onClick={() => {
                onFill(row)
              }}
            >
              {t('payments.dashboard.row.fill')}
            </Button>
          ) : null}
          <MoneyText amount={row.amount ?? null} currency={row.currency ?? null} />
        </span>
      </DataCell>
    </DataRow>
  )
}

function titleOf(
  t: TFunction,
  language: string,
  today: string,
  group: RowGroup,
  days: number | null,
): string {
  const count = t('payments.dashboard.group.count', { count: group.rows.length })
  if (group.kind === GroupKind.DATE && group.date !== null) {
    return [
      shortDate(group.date, language, today),
      days === null ? null : formatDayCount(t, days),
      count,
    ]
      .filter((part) => part !== null)
      .join(' · ')
  }
  return `${t(`payments.dashboard.group.${group.kind}`)} · ${count}`
}

function GroupSums({ group }: { readonly group: RowGroup }): ReactElement | null {
  const { t } = useTranslation()
  if (group.kind === GroupKind.SKIPPED) {
    return null
  }
  const sums = groupSums(group.rows)
  if (sums.totals.length === 0) {
    return <span>{t('payments.dashboard.group.noAmount')}</span>
  }
  return <MoneyTotals value={sums} />
}

interface TableProps {
  readonly groups: readonly RowGroup[]
  readonly today: string
  readonly openId: string | null
  readonly onOpen: (row: PaymentMonthRowBody) => void
  readonly onFill: (row: PaymentMonthRowBody) => void
}

/** One table: a header per due date, the overdue under "Po terminie", the invoice group apart. */
export function DashboardTable({
  groups,
  today,
  openId,
  onOpen,
  onFill,
}: TableProps): ReactElement {
  const { t, i18n } = useTranslation()
  return (
    <DataTable label={t('payments.dashboard.table.label')} columns={columnsOf(t)}>
      {groups.map((group) => [
        <DataGroupHeader
          key={group.key}
          title={titleOf(t, i18n.language, today, group, group.rows[0]?.dueInDays ?? null)}
          meta={<GroupSums group={group} />}
          {...(group.kind === GroupKind.OVERDUE ? { tone: 'danger' as const } : {})}
        />,
        ...group.rows.map((row) => (
          <PaymentRow
            key={row.id}
            row={row}
            today={today}
            selected={row.id === openId}
            onOpen={onOpen}
            onFill={onFill}
          />
        )),
      ])}
    </DataTable>
  )
}
