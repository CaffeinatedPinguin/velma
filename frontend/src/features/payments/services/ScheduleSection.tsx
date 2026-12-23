import { Button } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { DateField } from './fields'
import { nextDueText, rhythmDetail } from './format'
import { RhythmFields } from './RhythmFields'
import { ScheduleChangeDialog } from './ScheduleChangeDialog'
import type { ServiceFormModel } from './useServiceForm'
import { isSupportedDate, ServiceField } from './validation'
import styles from './services.module.css'

interface SectionProps {
  readonly model: ServiceFormModel
  readonly today: string
}

/** The sentence under the rhythm of a new service: "Co miesiąc, 10. dnia."; null while it is invalid. */
function useSummary({ model, today }: SectionProps): string | null {
  const { t, i18n } = useTranslation()
  const { draft } = model
  const valid = model.message(ServiceField.INTERVAL) === undefined && isSupportedDate(draft.anchor)

  if (!valid || !/^\d+$/.test(draft.interval)) {
    return null
  }

  const schedule = {
    anchor: draft.anchor,
    effectiveFrom: draft.anchor,
    interval: Number(draft.interval),
    unit: draft.unit,
    variant: draft.variant,
  }

  return rhythmDetail(t, schedule, i18n.language, today)
}

function NewRhythm({ model, today }: SectionProps): ReactElement {
  const { t } = useTranslation()
  const summary = useSummary({ model, today })

  return (
    <>
      <RhythmFields
        rhythm={model.draft}
        intervalError={model.message(ServiceField.INTERVAL)}
        onChange={model.change}
        onIntervalBlur={() => {
          model.touch(ServiceField.INTERVAL)
        }}
      />
      <DateField
        label={t('payments.services.field.anchor')}
        value={model.draft.anchor}
        error={model.message(ServiceField.ANCHOR)}
        onChange={(anchor) => {
          model.change({ anchor })
        }}
        onBlur={() => {
          model.touch(ServiceField.ANCHOR)
        }}
      />
      {summary === null ? null : <p className={styles.summary}>{summary}</p>}
    </>
  )
}

interface ExistingProps {
  readonly service: PaymentServiceResponse
  readonly today: string
}

function ExistingSummary({ service, today }: ExistingProps): ReactElement {
  const { t, i18n } = useTranslation()
  const next = nextDueText(
    t,
    { date: service.nextDueDate, variant: service.schedule.variant },
    i18n.language,
    today,
  )

  return (
    <p className={styles.summary}>
      {rhythmDetail(t, service.schedule, i18n.language, today)}
      {next === null ? '' : ` · ${t('payments.services.details.nextDue')}: ${next}`}
    </p>
  )
}

/** The rhythm of an existing service is read only here; its own action changes it. */
function ExistingRhythm({ service, today }: ExistingProps): ReactElement {
  const { t } = useTranslation()
  const [changing, setChanging] = useState(false)

  return (
    <>
      <ExistingSummary service={service} today={today} />
      <Button
        variant="default"
        style={{ alignSelf: 'flex-start' }}
        onClick={() => {
          setChanging(true)
        }}
      >
        {t('payments.services.schedule.open')}
      </Button>
      {changing ? (
        <ScheduleChangeDialog
          service={service}
          today={today}
          onClose={() => {
            setChanging(false)
          }}
        />
      ) : null}
    </>
  )
}

/** "Powtarzanie": written for a new service, changed through its own action for an existing one. */
export function ScheduleSection({
  model,
  today,
  service,
}: SectionProps & { readonly service: PaymentServiceResponse | null }): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <h3 className={styles.sectionTitle}>{t('payments.services.field.rhythmHeading')}</h3>
      {service === null ? (
        <NewRhythm model={model} today={today} />
      ) : (
        <ExistingRhythm service={service} today={today} />
      )}
    </>
  )
}
