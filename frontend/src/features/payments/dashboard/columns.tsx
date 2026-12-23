import type { TFunction } from 'i18next'
import type { DataColumn } from '../../../shared/ui'
import styles from './dashboard.module.css'

export const KEY_NAME = 'name'
export const KEY_LEFT = 'left'
export const KEY_WHEN = 'when'
export const KEY_METHOD = 'method'
export const KEY_AMOUNT = 'amount'
export const KEY_MENU = 'menu'

/** The columns of the mockup; the name and the amount stay in a narrow container. */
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
    {
      key: KEY_MENU,
      header: <span className={styles.srOnly}>{t('payments.dashboard.table.actions')}</span>,
      width: '2.75rem',
      keep: true,
    },
  ]
}
