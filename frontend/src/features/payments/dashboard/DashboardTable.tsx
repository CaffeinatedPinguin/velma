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
import { MoneyText } from '../components/MoneyText'
import { MoneyTotals } from '../components/MoneyTotals'
import { formatDayCount } from '../format/days'
import { monthTitle } from '../format/months'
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
import type { Notice } from '../occurrences/useOccurrenceActions'
import { RowMenu } from './RowMenu'
import { GroupKind, groupSums } from './groups'
import type { RowGroup } from './groups'
import styles from './dashboard.module.css'

const DATE_LENGTH = 'YYYY-MM-DD'.length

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

  const showsDate =
    row.bucket === OccurrenceBucket.OVERDUE ||
    row.bucket === OccurrenceBucket.SETTLED ||
    row.bucket === OccurrenceBucket.SKIPPED
  const date = row.dueDate ?? row.paidAt?.slice(0, DATE_LENGTH) ?? null

  return showsDate && date !== null ? shortDate(date, language, today) : null
}

function leftOf(t: TFunction, row: PaymentMonthRowBody): string | null {
  const late = row.bucket === OccurrenceBucket.OVERDUE

  return late && row.dueInDays !== null && row.dueInDays !== undefined
    ? formatDayCount(t, row.dueInDays)
    : null
}

function textsOf(
  t: TFunction,
  language: string,
  today: string,
  row: PaymentMonthRowBody,
): RowTexts {
  return {
    left: leftOf(t, row),
    when: whenOf(t, language, today, row),
    method: row.method === null || row.method === undefined ? null : methodLabel(t, row.method),
  }
}

interface RowProps {
  readonly row: PaymentMonthRowBody
  readonly today: string
  readonly timeZone: string
  readonly selected: boolean
  readonly onOpen: (row: PaymentMonthRowBody) => void
  readonly onFill: (row: PaymentMonthRowBody) => void
  readonly onNotice: (notice: Notice | null) => void
}

function Carried({ row }: { readonly row: PaymentMonthRowBody }): ReactElement | null {
  const { t, i18n } = useTranslation()

  if (!row.carried || row.month === null || row.month === undefined) {
    return null
  }

  return (
    <span className={styles.muted}>
      {t('payments.dashboard.row.carried', { month: monthTitle(row.month, i18n.language) })}
    </span>
  )
}

function NameCell({
  row,
  texts,
  onOpen,
}: Pick<RowProps, 'row' | 'onOpen'> & { readonly texts: RowTexts }): ReactElement {
  return (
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
          <Carried row={row} />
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
  )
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

function AmountCell({ row, onFill }: Pick<RowProps, 'row' | 'onFill'>): ReactElement {
  const { t } = useTranslation()

  return (
    <span className={styles.endCell}>
      {row.bucket === OccurrenceBucket.AWAITING_INVOICE ? (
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
  )
}

function PaymentRow(props: RowProps): ReactElement {
  const { row, today, selected, onOpen, onFill } = props
  const { t, i18n } = useTranslation()
  const texts = textsOf(t, i18n.language, today, row)
  const late = row.bucket === OccurrenceBucket.OVERDUE

  return (
    <DataRow mark={late ? RowMarkTone.DANGER : undefined} selected={selected}>
      <DataCell column={KEY_NAME}>
        <NameCell row={row} texts={texts} onOpen={onOpen} />
      </DataCell>
      <DataCell column={KEY_LEFT}>
        {texts.left === null ? null : <span className={styles.late}>{texts.left}</span>}
      </DataCell>
      <DataCell column={KEY_WHEN}>{texts.when}</DataCell>
      <DataCell column={KEY_METHOD}>
        <MethodCell row={row} text={texts.method} />
      </DataCell>
      <DataCell column={KEY_AMOUNT}>
        <AmountCell row={row} onFill={onFill} />
      </DataCell>
      <DataCell column={KEY_MENU}>
        <RowMenu row={row} timeZone={props.timeZone} onNotice={props.onNotice} />
      </DataCell>
    </DataRow>
  )
}

interface HeaderTexts {
  readonly language: string
  readonly today: string
}

function titleOf(t: TFunction, texts: HeaderTexts, group: RowGroup): string {
  const count = t('payments.dashboard.group.count', { count: group.rows.length })

  if (group.kind !== GroupKind.DATE || group.date === null) {
    return `${t(`payments.dashboard.group.${group.kind}`)} · ${count}`
  }

  const days = group.rows[0]?.dueInDays

  return [
    shortDate(group.date, texts.language, texts.today),
    days === null || days === undefined ? null : formatDayCount(t, days),
    count,
  ]
    .filter((part) => part !== null)
    .join(' · ')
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
  readonly timeZone: string
  readonly openId: string | null
  readonly onOpen: (row: PaymentMonthRowBody) => void
  readonly onFill: (row: PaymentMonthRowBody) => void
  readonly onNotice: (notice: Notice | null) => void
}

/** One table: a header per due date, the overdue under "Po terminie", the invoice group apart. */
export function DashboardTable({
  groups,
  today,
  timeZone,
  openId,
  onOpen,
  onFill,
  onNotice,
}: TableProps): ReactElement {
  const { t, i18n } = useTranslation()
  const texts = { language: i18n.language, today }

  return (
    <DataTable label={t('payments.dashboard.table.label')} columns={columnsOf(t)}>
      {groups.map((group) => [
        <DataGroupHeader
          key={group.key}
          title={titleOf(t, texts, group)}
          meta={<GroupSums group={group} />}
          {...(group.kind === GroupKind.OVERDUE ? { tone: 'danger' as const } : {})}
        />,
        ...group.rows.map((row) => (
          <PaymentRow
            key={row.id}
            row={row}
            today={today}
            timeZone={timeZone}
            selected={row.id === openId}
            onOpen={onOpen}
            onFill={onFill}
            onNotice={onNotice}
          />
        )),
      ])}
    </DataTable>
  )
}
