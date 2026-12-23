import { UnstyledButton } from '@mantine/core'
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type {
  PaymentStatisticsResponse,
  PaymentStatisticsRowBody,
  PaymentStatisticsTableBody,
} from '../../../shared/api/generated/types'
import { TotalAmount } from '../components/TotalAmount'
import { monthName, monthShort } from '../format/months'
import { AmountCell, RowName } from './StatisticsCells'
import styles from './statistics.module.css'

interface TableProps {
  readonly table: PaymentStatisticsTableBody
  readonly months: readonly string[]
  readonly skipped: PaymentStatisticsResponse['skipped']
}

function skippedOf(
  skipped: PaymentStatisticsResponse['skipped'],
  row: PaymentStatisticsRowBody,
): readonly number[] {
  const serviceId = row.service?.id ?? null

  return skipped.find((entry) => (entry.serviceId ?? null) === serviceId)?.counts ?? []
}

function useCurrencyLabel(currency: string | null | undefined): string {
  const { t } = useTranslation()

  return currency ?? t('payments.statistics.noCurrency')
}

function Head({ months }: { readonly months: readonly string[] }): ReactElement {
  const { t, i18n } = useTranslation()

  return (
    <thead>
      <tr>
        <th scope="col">{t('payments.statistics.service')}</th>
        {months.map((month) => (
          <th key={month} scope="col" title={monthName(month, i18n.language)}>
            {monthShort(month, i18n.language)}
          </th>
        ))}
        <th scope="col">{t('payments.statistics.total')}</th>
      </tr>
    </thead>
  )
}

function Line({
  row,
  months,
  counts,
}: {
  readonly row: PaymentStatisticsRowBody
  readonly months: readonly string[]
  readonly counts: readonly number[]
}): ReactElement {
  return (
    <tr>
      <th scope="row">
        <RowName row={row} />
      </th>
      {row.months.map((total, index) => (
        <td key={months[index] ?? index}>
          <AmountCell total={total} skipped={counts[index] ?? 0} />
        </td>
      ))}
      <td className={styles.rowTotal}>
        <AmountCell total={row.total} />
      </td>
    </tr>
  )
}

function Foot({ table }: { readonly table: PaymentStatisticsTableBody }): ReactElement {
  const { t } = useTranslation()

  return (
    <tfoot>
      <tr>
        <th scope="row">{t('payments.statistics.sum')}</th>
        {table.monthTotals.map((total, index) => (
          <td key={index}>
            <AmountCell total={total} />
          </td>
        ))}
        <td>
          <AmountCell total={table.grandTotal} />
        </td>
      </tr>
    </tfoot>
  )
}

/** One real table per currency: services in rows, six months and the sum in columns. */
export function StatisticsTable({ table, months, skipped }: TableProps): ReactElement {
  const { t } = useTranslation()
  const currency = useCurrencyLabel(table.currency)

  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <caption>{t('payments.statistics.tableLabel', { currency })}</caption>
        <Head months={months} />
        <tbody>
          {table.rows.map((row) => (
            <Line
              key={row.service?.id ?? 'one-off'}
              row={row}
              months={months}
              counts={skippedOf(skipped, row)}
            />
          ))}
        </tbody>
        <Foot table={table} />
      </table>
    </div>
  )
}

interface AccordionProps {
  readonly row: PaymentStatisticsRowBody
  readonly months: readonly string[]
  readonly counts: readonly number[]
  readonly currency: string | null | undefined
}

function MonthLines({ row, months, counts, currency }: AccordionProps): ReactElement {
  const { t, i18n } = useTranslation()

  return (
    <div className={styles.accBody}>
      {[...row.months.keys()].reverse().map((index) => {
        const total = row.months[index] ?? row.total
        const skipped = counts[index] ?? 0

        return (
          <div key={months[index] ?? index} className={styles.accLine}>
            <span>{monthName(months[index] ?? '', i18n.language)}</span>
            <span>
              {skipped > 0 && !total.hasData ? (
                t('payments.statistics.skipped', { count: skipped })
              ) : (
                <TotalAmount total={total} currency={currency} />
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function AccordionRow(props: AccordionProps): ReactElement {
  const [open, setOpen] = useState(false)
  const Chevron = open ? IconChevronDown : IconChevronRight

  return (
    <li>
      <UnstyledButton
        className={styles.accHead}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
        }}
      >
        <Chevron size="1rem" aria-hidden />
        <span className={styles.accTitle}>
          <RowName row={props.row} />
        </span>
        <TotalAmount total={props.row.total} currency={props.currency} />
      </UnstyledButton>
      {open ? <MonthLines {...props} /> : null}
    </li>
  )
}

/** The phone form of a currency: a service folds to its sum and opens to its months. */
export function StatisticsAccordion({ table, months, skipped }: TableProps): ReactElement {
  const { t } = useTranslation()
  const currency = useCurrencyLabel(table.currency)

  return (
    <section className={styles.card} aria-label={t('payments.statistics.tableLabel', { currency })}>
      <div className={styles.cardHead}>{t('payments.statistics.servicesIn', { currency })}</div>
      <ul className={styles.list}>
        {table.rows.map((row) => (
          <AccordionRow
            key={row.service?.id ?? 'one-off'}
            row={row}
            months={months}
            counts={skippedOf(skipped, row)}
            currency={table.currency}
          />
        ))}
      </ul>
      <div className={styles.accTotal}>
        <span>{t('payments.statistics.sum')}</span>
        <TotalAmount total={table.grandTotal} currency={table.currency} />
      </div>
    </section>
  )
}
