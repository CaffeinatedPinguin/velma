import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMethodResponse } from '../../../shared/api/generated/types'
import { DataCell, DataRow, DataTable, TagChip } from '../../../shared/ui'
import type { DataColumn } from '../../../shared/ui'
import { expiryWarning } from './expiry'
import { expiryText, PaymentMethodType } from './model'
import type { ExpiryWarning } from './expiry'
import styles from './methods.module.css'

/**
 * The columns of the methods table, in order. The "Użycie" column of the mockup
 * (the number of services where the method is the default) is not here: the
 * method response does not carry that number yet. When it does, add a column
 * `{ key: 'usage', header, width: '9rem' }` here and a `<DataCell column="usage">`
 * in `MethodRow`; nothing else changes.
 */
const KEY_NAME = 'name'
const KEY_KIND = 'kind'
const KEY_DETAILS = 'details'

function columnsOf(t: TFunction): readonly DataColumn[] {
  return [
    {
      key: KEY_NAME,
      header: t('payments.methods.table.name'),
      width: 'minmax(0, 1fr)',
      keep: true,
    },
    { key: KEY_KIND, header: t('payments.methods.table.kind'), width: '8.5rem' },
    { key: KEY_DETAILS, header: t('payments.methods.table.details'), width: 'minmax(0, 18rem)' },
  ]
}

function expiryLabel(t: TFunction, warning: ExpiryWarning): string {
  if (warning.days < 0) {
    return t('payments.methods.expiry.expired')
  }
  if (warning.days === 0) {
    return t('payments.methods.expiry.today')
  }
  return t('payments.methods.expiry.soon', { count: warning.days })
}

function cardDetails(t: TFunction, method: PaymentMethodResponse): string {
  const parts: string[] = []
  if (method.lastFour !== null && method.lastFour !== undefined) {
    parts.push(t('payments.methods.cardDigits', { lastFour: method.lastFour }))
  }
  const expiry = expiryText(method.expiryMonth, method.expiryYear)
  if (expiry !== '') {
    parts.push(t('payments.methods.validUntil', { expiry }))
  }
  return parts.join(' · ')
}

/** "•••• 4242 · ważna do 01/2027", the bank, the PayPal address or nothing. */
function detailsOf(t: TFunction, method: PaymentMethodResponse): string {
  switch (method.type) {
    case PaymentMethodType.CARD:
      return cardDetails(t, method)
    case PaymentMethodType.BANK_ACCOUNT:
      return method.bankName ?? ''
    case PaymentMethodType.PAYPAL:
      return method.paypalEmail ?? ''
    case PaymentMethodType.CASH:
    case PaymentMethodType.OTHER:
      return ''
  }
}

function ExpiryText({ warning }: { readonly warning: ExpiryWarning }): ReactElement {
  const { t } = useTranslation()
  return (
    <span className={styles.expiry} data-tone={warning.tone}>
      {expiryLabel(t, warning)}
    </span>
  )
}

interface MethodRowProps {
  readonly method: PaymentMethodResponse
  readonly today: string
  readonly selected: boolean
  readonly onOpen: (method: PaymentMethodResponse) => void
}

function MethodRow({ method, today, selected, onOpen }: MethodRowProps): ReactElement {
  const { t } = useTranslation()
  const warning = expiryWarning(method, today)
  const details = detailsOf(t, method)
  return (
    <DataRow mark={warning?.tone} selected={selected}>
      <DataCell column={KEY_NAME}>
        <span className={styles.nameBlock}>
          <span className={styles.nameLine}>
            <button
              type="button"
              className={styles.link}
              onClick={() => {
                onOpen(method)
              }}
            >
              {method.name}
            </button>
            {method.singleUse ? <TagChip name={t('payments.methods.singleUse')} /> : null}
          </span>
          <span className={styles.narrowSub}>
            <span>{t(`payments.methods.kind.${method.type}`)}</span>
            {details === '' ? null : <span>{details}</span>}
            {warning === null ? null : <ExpiryText warning={warning} />}
          </span>
        </span>
      </DataCell>
      <DataCell column={KEY_KIND}>{t(`payments.methods.kind.${method.type}`)}</DataCell>
      <DataCell column={KEY_DETAILS}>
        {details}
        {warning === null ? null : (
          <>
            {details === '' ? null : ' '}
            <ExpiryText warning={warning} />
          </>
        )}
      </DataCell>
    </DataRow>
  )
}

interface MethodsTableProps {
  readonly methods: readonly PaymentMethodResponse[]
  readonly today: string
  readonly selectedId: string | null
  readonly onOpen: (method: PaymentMethodResponse) => void
}

export function MethodsTable({
  methods,
  today,
  selectedId,
  onOpen,
}: MethodsTableProps): ReactElement {
  const { t } = useTranslation()
  return (
    <DataTable label={t('payments.methods.table.label')} columns={columnsOf(t)}>
      {methods.map((method) => (
        <MethodRow
          key={method.id}
          method={method}
          today={today}
          selected={method.id === selectedId}
          onOpen={onOpen}
        />
      ))}
    </DataTable>
  )
}
