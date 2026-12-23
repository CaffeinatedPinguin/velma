import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMethodResponse } from '../../../shared/api/generated/types'
import {
  DataCell,
  DataRow,
  DataRowName,
  DataRowTitle,
  DataTable,
  TagChip,
} from '../../../shared/ui'
import { dayjs } from '../../../shared/date/dayjs'
import type { DataColumn } from '../../../shared/ui'
import { expiryWarning } from './expiry'
import { expiryText, PaymentMethodType } from './model'
import type { ExpiryWarning } from './expiry'
import styles from './methods.module.css'

const USED_ON_FORMAT = 'D MMM'
const KEY_NAME = 'name'
const KEY_KIND = 'kind'
const KEY_DETAILS = 'details'
const KEY_USAGE = 'usage'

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
    { key: KEY_USAGE, header: t('payments.methods.table.usage'), width: '9rem' },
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

function cardDetails(t: TFunction, method: PaymentMethodResponse, usedOn: string): string {
  const parts: string[] = []

  if (method.lastFour !== null && method.lastFour !== undefined) {
    parts.push(t('payments.methods.cardDigits', { lastFour: method.lastFour }))
  }

  const expiry = expiryText(method.expiryMonth, method.expiryYear)

  if (expiry !== '') {
    parts.push(t('payments.methods.validUntil', { expiry }))
  }

  if (usedOn !== '') {
    parts.push(t('payments.methods.usedOn', { date: usedOn }))
  }

  return parts.join(' · ')
}

/** "•••• 4242 · ważna do 01/2027", the bank, the PayPal address or nothing. */
function detailsOf(t: TFunction, method: PaymentMethodResponse, usedOn: string): string {
  switch (method.type) {
    case PaymentMethodType.CARD:
      return cardDetails(t, method, usedOn)
    case PaymentMethodType.BANK_ACCOUNT:
      return method.bankName ?? ''
    case PaymentMethodType.PAYPAL:
      return method.paypalEmail ?? ''
    case PaymentMethodType.CASH:
    case PaymentMethodType.OTHER:
      return ''
  }
}

function UsageCell({ count }: { readonly count: number }): ReactElement {
  const { t } = useTranslation()

  return (
    <DataCell column={KEY_USAGE}>
      {count > 0 ? t('payments.methods.defaultIn', { count }) : ''}
    </DataCell>
  )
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
  readonly timeZone: string
  readonly selected: boolean
  readonly onOpen: (method: PaymentMethodResponse) => void
}

/** "2 sty": the day a retired single-use card was spent, in the person's zone and language. */
function usedOnOf(method: PaymentMethodResponse, timeZone: string, language: string): string {
  if (!method.retired || !method.singleUse || !method.usedAt) {
    return ''
  }

  return dayjs(method.usedAt).tz(timeZone).locale(language).format(USED_ON_FORMAT)
}

interface NameProps {
  readonly method: PaymentMethodResponse
  readonly details: string
  readonly warning: ExpiryWarning | null
  readonly onOpen: (method: PaymentMethodResponse) => void
}

function MethodName({ method, details, warning, onOpen }: NameProps): ReactElement {
  const { t } = useTranslation()

  return (
    <DataRowName
      title={
        <DataRowTitle
          onClick={() => {
            onOpen(method)
          }}
        >
          {method.name}
        </DataRowTitle>
      }
      labels={method.singleUse ? <TagChip name={t('payments.methods.singleUse')} /> : null}
      narrow={
        <>
          <span>{t(`payments.methods.kind.${method.type}`)}</span>
          {details === '' ? null : <span>{details}</span>}
          {warning === null ? null : <ExpiryText warning={warning} />}
        </>
      }
    />
  )
}

function MethodRow({ method, today, timeZone, selected, onOpen }: MethodRowProps): ReactElement {
  const { t, i18n } = useTranslation()
  const warning = expiryWarning(method, today)
  const details = detailsOf(t, method, usedOnOf(method, timeZone, i18n.language))

  return (
    <DataRow mark={warning?.tone} selected={selected}>
      <DataCell column={KEY_NAME}>
        <MethodName method={method} details={details} warning={warning} onOpen={onOpen} />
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
      <UsageCell count={method.defaultServiceCount} />
    </DataRow>
  )
}

interface MethodsTableProps {
  readonly methods: readonly PaymentMethodResponse[]
  readonly today: string
  readonly timeZone: string
  readonly selectedId: string | null
  readonly onOpen: (method: PaymentMethodResponse) => void
}

export function MethodsTable({
  methods,
  today,
  timeZone,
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
          timeZone={timeZone}
          selected={method.id === selectedId}
          onOpen={onOpen}
        />
      ))}
    </DataTable>
  )
}
