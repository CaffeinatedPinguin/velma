import { Link } from '@tanstack/react-router'
import type { CSSProperties, ReactElement, ReactNode } from 'react'
import { createContext, useContext, useMemo } from 'react'
import { RowMark } from './RowMark'
import type { RowMarkTone } from './rowMarkTone'
import groupStyles from './groupCard.module.css'
import styles from './dataTable.module.css'

export interface DataColumn {
  /** The key the cells of this column name; unique in one table. */
  readonly key: string
  readonly header: ReactNode
  /** A CSS grid track, for example `minmax(0, 1fr)` or `7rem`. */
  readonly width: string
  readonly align?: 'end'
  /** A key column stays in a narrow container; the others are hidden there. */
  readonly keep?: boolean
}

const ColumnsContext = createContext<ReadonlyMap<string, DataColumn>>(new Map())

interface DataTableProps {
  /** The accessible name of the table card. */
  readonly label: string
  readonly columns: readonly DataColumn[]
  /** Rows and group headers: `DataRow` and `DataGroupHeader` elements. */
  readonly children: ReactNode
}

function tracks(columns: readonly DataColumn[]): string {
  return columns.map((column) => column.width).join(' ')
}

/**
 * The one table of the services, methods, month and statistics screens: a card
 * with a header strip and rows. Its container (not the window) decides when only
 * the key columns stay, so an open inspector narrows it the same way.
 */
export function DataTable({ label, columns, children }: DataTableProps): ReactElement {
  const byKey = useMemo(() => new Map(columns.map((column) => [column.key, column])), [columns])
  const style = {
    '--data-table-columns': tracks(columns),
    '--data-table-columns-narrow': tracks(columns.filter((column) => column.keep === true)),
  } as CSSProperties

  return (
    <div className={styles.container} style={style}>
      <section className={groupStyles.group} aria-label={label}>
        <div className={`${groupStyles.groupHeader ?? ''} ${styles.head ?? ''}`}>
          <div className={styles.cells}>
            {columns.map((column) => (
              <span
                key={column.key}
                className={`${groupStyles.groupTitle ?? ''} ${styles.headCell ?? ''}`}
                data-align={column.align}
                data-extra={column.keep === true ? undefined : true}
              >
                {column.header}
              </span>
            ))}
          </div>
        </div>
        <ColumnsContext.Provider value={byKey}>
          <ul className={groupStyles.groupRows}>{children}</ul>
        </ColumnsContext.Provider>
      </section>
    </div>
  )
}

interface DataRowProps {
  /** A coloured bar at the start; say the same in the cells, colour is never alone. */
  readonly mark?: RowMarkTone | undefined
  /** The row whose details are open in the inspector. */
  readonly selected?: boolean | undefined
  readonly children: ReactNode
}

/** One row; its cells are `DataCell`s in the order of the columns. */
export function DataRow({ mark, selected, children }: DataRowProps): ReactElement {
  return (
    <li className={styles.row} data-selected={selected === true ? true : undefined}>
      <RowMark tone={mark} />
      <div className={styles.cells}>{children}</div>
    </li>
  )
}

interface DataCellProps {
  readonly column: string
  readonly children?: ReactNode
}

/** A cell of the named column; it follows the column's alignment and narrow rule. */
export function DataCell({ column, children }: DataCellProps): ReactElement {
  const definition = useContext(ColumnsContext).get(column)

  return (
    <span
      className={styles.cell}
      data-align={definition?.align}
      data-extra={definition?.keep === true ? undefined : true}
    >
      {children}
    </span>
  )
}

interface DataGroupHeaderProps {
  readonly title: ReactNode
  /** The right side, for example the sums of the group. */
  readonly meta?: ReactNode
  readonly tone?: 'danger'
}

/** A header row for a group of rows, such as one due date of the month. */
export function DataGroupHeader({ title, meta, tone }: DataGroupHeaderProps): ReactElement {
  return (
    <li className={styles.groupRow} data-tone={tone}>
      <span>{title}</span>
      {meta === undefined ? null : <span className={styles.groupMeta}>{meta}</span>}
    </li>
  )
}

interface DataRowTitleButtonProps {
  readonly children: ReactNode
  readonly onClick: () => void
  readonly to?: undefined
}

interface DataRowTitleLinkProps {
  readonly children: ReactNode
  /** The router address of the record; a link keeps open-in-new-tab and middle click. */
  readonly to: string
  readonly onClick?: undefined
}

/**
 * The clickable title of a row: a button when the row opens a panel (`onClick`),
 * a router link when it opens a page (`to`). Both look the same.
 */
export function DataRowTitle(props: DataRowTitleButtonProps | DataRowTitleLinkProps): ReactElement {
  if (props.to !== undefined) {
    return (
      <Link to={props.to} className={styles.rowTitle}>
        {props.children}
      </Link>
    )
  }

  return (
    <button type="button" className={styles.rowTitle} onClick={props.onClick}>
      {props.children}
    </button>
  )
}
