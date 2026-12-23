import { Button, Title } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconArrowLeft, IconRepeat, IconX } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { useBusinessDate } from '../../../shared/date'
import {
  inspectorStyles,
  InspectorTabs,
  MOBILE_QUERY,
  TooltipActionIcon,
  TOUCH_TARGET_REM,
  useOpenFocus,
} from '../../../shared/ui'
import { documentTab } from './documentsTab'
import { PaymentForm } from '../occurrences/PaymentForm'
import { ServiceDataTab } from './ServiceDataTab'
import { ServiceHistoryTab } from './ServiceHistoryTab'
import { ServiceMenu } from './ServiceMenu'
import { ServiceTab, ServiceTargetKind } from './model'
import type { ServiceNavigation } from './useServiceNavigation'

const ICON_SIZE = '1rem'
const TITLE_ORDER = 3

interface DetailsProps {
  readonly service: PaymentServiceResponse
  readonly timeZone: string
  readonly nav: ServiceNavigation
}

interface HeaderProps {
  readonly service: PaymentServiceResponse
  readonly today: string
  readonly nav: ServiceNavigation
  readonly onAddPayment: () => void
}

function Actions({ service, today, nav, onAddPayment }: HeaderProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <Button
        variant="default"
        onClick={() => {
          nav.go({ kind: ServiceTargetKind.EDIT, id: service.id })
        }}
      >
        {t('common.edit')}
      </Button>
      <ServiceMenu service={service} today={today} nav={nav} onAddPayment={onAddPayment} />
    </>
  )
}

function PhoneHeader(props: HeaderProps): ReactElement {
  const { t } = useTranslation()
  const { service, nav } = props

  return (
    <div className={inspectorStyles.phoneHeader}>
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        size={TOUCH_TARGET_REM}
        label={t('payments.services.details.close')}
        onClick={() => {
          nav.go({ kind: ServiceTargetKind.NONE })
        }}
      >
        <IconArrowLeft size={ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
      <Title order={TITLE_ORDER} className={inspectorStyles.phoneTitle}>
        {service.title}
      </Title>
      <Actions {...props} />
    </div>
  )
}

function DesktopHeader(props: HeaderProps): ReactElement {
  const { t } = useTranslation()
  const { service, nav } = props

  return (
    <div className={inspectorStyles.header}>
      <span className={inspectorStyles.headerIcon}>
        <IconRepeat size={ICON_SIZE} aria-hidden />
      </span>
      <Title order={TITLE_ORDER} className={inspectorStyles.headerTitle}>
        {service.title}
      </Title>
      <div className={inspectorStyles.headerMeta} />
      <Actions {...props} />
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        label={t('payments.services.details.close')}
        onClick={() => {
          nav.go({ kind: ServiceTargetKind.NONE })
        }}
      >
        <IconX size={ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
    </div>
  )
}

function DetailsHeader(props: HeaderProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const { service } = props
  const meta = t('payments.services.details.meta', {
    type: t(`payments.services.type.${service.type}`),
    state: t(`payments.services.state.${service.state}`),
  })

  return (
    <>
      {isPhone ? <PhoneHeader {...props} /> : <DesktopHeader {...props} />}
      <p className={inspectorStyles.meta}>{meta}</p>
    </>
  )
}

/** The details of one service in the inspector (the whole screen on a phone), in tabs. */
export function ServiceDetails({ service, timeZone, nav }: DetailsProps): ReactElement {
  const [adding, setAdding] = useState(false)

  if (adding) {
    const back = (): void => {
      setAdding(false)
      nav.setDirty(false)
    }

    return (
      <PaymentForm
        serviceId={service.id}
        defaultCurrency={service.currency}
        onSaved={back}
        onClose={back}
        onDirtyChange={nav.setDirty}
      />
    )
  }

  return (
    <DetailsView
      service={service}
      timeZone={timeZone}
      nav={nav}
      onAddPayment={() => {
        setAdding(true)
      }}
    />
  )
}

function DetailsTabs({
  service,
  today,
}: {
  readonly service: PaymentServiceResponse
  readonly today: string
}): ReactElement {
  const { t } = useTranslation()
  const [tab, setTab] = useState<string>(ServiceTab.DATA)

  return (
    <div className={inspectorStyles.scroll}>
      <InspectorTabs
        label={t('payments.services.details.tabs')}
        value={tab}
        onChange={setTab}
        tabs={[
          {
            value: ServiceTab.DATA,
            label: t('payments.services.tab.data'),
            panel: <ServiceDataTab service={service} today={today} />,
          },
          {
            value: ServiceTab.HISTORY,
            label: t('payments.services.tab.history'),
            // Mounted only when opened: reading the history generates the due periods.
            panel:
              tab === ServiceTab.HISTORY ? (
                <ServiceHistoryTab serviceId={service.id} today={today} />
              ) : null,
          },
          documentTab(service.id, t('payments.services.tab.documents')),
        ]}
      />
    </div>
  )
}

function DetailsView({
  service,
  timeZone,
  nav,
  onAddPayment,
}: DetailsProps & { readonly onAddPayment: () => void }): ReactElement {
  const today = useBusinessDate(timeZone)
  const section = useOpenFocus()

  return (
    <section
      ref={section}
      tabIndex={-1}
      className={inspectorStyles.editor}
      aria-label={service.title}
    >
      <DetailsHeader service={service} today={today} nav={nav} onAddPayment={onAddPayment} />
      <DetailsTabs service={service} today={today} />
    </section>
  )
}
