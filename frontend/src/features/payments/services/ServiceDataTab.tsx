import type { TFunction } from 'i18next'
import { Link } from '@tanstack/react-router'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { CopyValueButton, TagChip } from '../../../shared/ui'
import { MoneyText } from '../components/MoneyText'
import { PaymentsRoutePath } from '../model'
import { methodLabel } from '../format/methodLabel'
import { nextDueText, rhythmDetail } from './format'
import { isWebAddress } from '../format/webAddress'
import styles from './services.module.css'

interface DataTabProps {
  readonly service: PaymentServiceResponse
  readonly today: string
}

interface FactProps {
  readonly label: string
  readonly children: ReactNode
}

function Fact({ label, children }: FactProps): ReactElement {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </>
  )
}

/** A fact is shown only when it has a value; an empty field leaves no empty row. */
function present(value: string | null | undefined): value is string {
  return value !== null && value !== undefined && value !== ''
}

function yesNo(t: TFunction, value: boolean): string {
  return t(value ? 'payments.services.yes' : 'payments.services.no')
}

function RenewalLinks({
  service,
}: {
  readonly service: PaymentServiceResponse
}): ReactElement | null {
  const { t } = useTranslation()
  const { previous, next } = service

  if ((previous === null || previous === undefined) && (next === null || next === undefined)) {
    return null
  }

  return (
    <>
      {previous === null || previous === undefined ? null : (
        <Fact label={t('payments.services.details.previous')}>
          <Link
            className={styles.inlineLink}
            to={PaymentsRoutePath.SERVICE_DETAIL}
            params={{ serviceId: previous.id }}
            search={(current) => current}
          >
            {previous.title}
          </Link>
        </Fact>
      )}
      {next === null || next === undefined ? null : (
        <Fact label={t('payments.services.details.next')}>
          <Link
            className={styles.inlineLink}
            to={PaymentsRoutePath.SERVICE_DETAIL}
            params={{ serviceId: next.id }}
            search={(current) => current}
          >
            {next.title}
          </Link>
        </Fact>
      )}
    </>
  )
}

function MainFacts({ service, today }: DataTabProps): ReactElement {
  const { t, i18n } = useTranslation()
  const due = nextDueText(
    t,
    { date: service.nextDueDate, variant: service.schedule.variant },
    i18n.language,
    today,
  )

  return (
    <>
      <Fact label={t('payments.services.details.amount')}>
        <MoneyText amount={service.defaultAmount ?? null} currency={service.currency ?? null} />
      </Fact>
      <Fact label={t('payments.services.details.rhythm')}>
        {rhythmDetail(t, service.schedule, i18n.language, today)}
      </Fact>
      {due === null ? null : <Fact label={t('payments.services.details.nextDue')}>{due}</Fact>}
      <Fact label={t('payments.services.details.method')}>
        {service.method === null || service.method === undefined
          ? t('payments.services.details.noMethod')
          : methodLabel(t, service.method)}
      </Fact>
      <Fact label={t('payments.services.details.settle')}>
        {t(`payments.services.settle.${service.settleMode}`)}
      </Fact>
    </>
  )
}

function OtherFacts({ service }: Pick<DataTabProps, 'service'>): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <Fact label={t('payments.services.details.autoRenew')}>{yesNo(t, service.autoRenew)}</Fact>
      {service.endDate === null || service.endDate === undefined ? null : (
        <Fact label={t('payments.services.details.endDate')}>{service.endDate}</Fact>
      )}
      {service.tags.length === 0 ? null : (
        <Fact label={t('payments.services.details.tags')}>
          {service.tags.map((tag) => (
            <TagChip key={tag.id} name={tag.name} />
          ))}
        </Fact>
      )}
      {present(service.description) ? (
        <Fact label={t('payments.services.details.description')}>{service.description}</Fact>
      ) : null}
    </>
  )
}

function ServiceBlock({ service, today }: DataTabProps): ReactElement {
  const { t } = useTranslation()

  return (
    <section className={styles.block}>
      <h3 className={styles.blockTitle}>{t('payments.services.details.service')}</h3>
      <dl className={styles.facts}>
        <MainFacts service={service} today={today} />
        <OtherFacts service={service} />
        <RenewalLinks service={service} />
      </dl>
    </section>
  )
}

/** The provider site as a link: only an http or https address is ever a link. */
function ProviderLink({ url }: { readonly url: string }): ReactElement {
  const { t } = useTranslation()

  if (!isWebAddress(url)) {
    return <span>{url}</span>
  }

  return (
    <a className={styles.inlineLink} href={url} target="_blank" rel="noopener noreferrer">
      {t('payments.services.details.openSite')}
    </a>
  )
}

function ProviderBlock({ service }: Pick<DataTabProps, 'service'>): ReactElement | null {
  const { t } = useTranslation()
  const { url, login, customerNumber, phone } = service.provider

  if (![url, login, customerNumber, phone].some(present)) {
    return null
  }

  return (
    <section className={styles.block}>
      <h3 className={styles.blockTitle}>{t('payments.services.details.provider')}</h3>
      <dl className={styles.facts}>
        {present(url) ? (
          <Fact label={t('payments.services.details.site')}>
            <ProviderLink url={url} />
          </Fact>
        ) : null}
        {present(login) ? <Fact label={t('payments.services.details.login')}>{login}</Fact> : null}
        {present(customerNumber) ? (
          <Fact label={t('payments.services.details.customerNumber')}>{customerNumber}</Fact>
        ) : null}
        {present(phone) ? <Fact label={t('payments.services.details.phone')}>{phone}</Fact> : null}
      </dl>
    </section>
  )
}

interface CopyFactProps {
  readonly label: string
  readonly value: string | null | undefined
}

function CopyFact({ label, value }: CopyFactProps): ReactElement | null {
  if (!present(value)) {
    return null
  }

  return (
    <Fact label={label}>
      {value}
      <CopyValueButton value={value} what={label} />
    </Fact>
  )
}

function TransferBlock({ service }: Pick<DataTabProps, 'service'>): ReactElement | null {
  const { t } = useTranslation()
  const { recipient, accountNumber, transferTitle } = service.provider

  if (![recipient, accountNumber, transferTitle].some(present)) {
    return null
  }

  return (
    <section className={styles.block}>
      <h3 className={styles.blockTitle}>{t('payments.services.details.transfer')}</h3>
      <dl className={styles.facts}>
        <CopyFact label={t('payments.services.details.recipient')} value={recipient} />
        <CopyFact label={t('payments.services.details.accountNumber')} value={accountNumber} />
        <CopyFact label={t('payments.services.details.transferTitle')} value={transferTitle} />
      </dl>
    </section>
  )
}

/** The "Dane" tab: the service, the provider and the transfer data with copy buttons. */
export function ServiceDataTab({ service, today }: DataTabProps): ReactElement {
  return (
    <div>
      <ServiceBlock service={service} today={today} />
      <ProviderBlock service={service} />
      <TransferBlock service={service} />
    </div>
  )
}
