import { Alert, Button, Title } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconArrowLeft, IconPencil, IconPlus, IconX } from '@tabler/icons-react'
import type { ReactElement, SyntheticEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { useBusinessDate } from '../../../shared/date'
import type { InspectorTab } from '../../../shared/ui'
import {
  DiscardChangesDialog,
  inspectorStyles,
  InspectorTabs,
  MOBILE_QUERY,
  TooltipActionIcon,
  TOUCH_TARGET_REM,
  useOpenFocus,
} from '../../../shared/ui'
import { useDirtyReport } from '../methods/useDirtyReport'
import { DataFields } from './DataFields'
import { MoreFields } from './MoreFields'
import { ProviderFields } from './ProviderFields'
import { ServiceTab, ServiceTargetKind } from './model'
import { SaveFailure } from './useServiceFeedback'
import { useServiceForm } from './useServiceForm'
import type { ServiceFormModel } from './useServiceForm'
import type { ServiceNavigation } from './useServiceNavigation'
import styles from './services.module.css'

const ICON_SIZE = '1rem'
const TITLE_ORDER = 3

interface FormProps {
  /** Null while a new service is written. */
  readonly service: PaymentServiceResponse | null
  readonly timeZone: string
  readonly nav: ServiceNavigation
}

interface HeaderProps {
  readonly title: string
  readonly create: boolean
  readonly onClose: () => void
}

function FormHeader({ title, create, onClose }: HeaderProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const label = t('payments.services.form.close')
  if (isPhone) {
    return (
      <div className={inspectorStyles.phoneHeader}>
        <TooltipActionIcon
          variant="subtle"
          color="gray"
          size={TOUCH_TARGET_REM}
          label={label}
          onClick={onClose}
        >
          <IconArrowLeft size={ICON_SIZE} aria-hidden />
        </TooltipActionIcon>
        <span className={inspectorStyles.phoneTitle}>{title}</span>
        <span />
      </div>
    )
  }
  const KindIcon = create ? IconPlus : IconPencil
  return (
    <div className={inspectorStyles.header}>
      <span className={inspectorStyles.headerIcon}>
        <KindIcon size={ICON_SIZE} aria-hidden />
      </span>
      <Title order={TITLE_ORDER} className={inspectorStyles.headerTitle}>
        {title}
      </Title>
      <div className={inspectorStyles.headerMeta} />
      <TooltipActionIcon variant="subtle" color="gray" label={label} onClick={onClose}>
        <IconX size={ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
    </div>
  )
}

function FailureAlert({ failure }: { readonly failure: SaveFailure }): ReactElement | null {
  const { t } = useTranslation()
  if (failure === SaveFailure.NONE) {
    return null
  }
  const key = failure === SaveFailure.MISSING ? 'missing' : 'failed'
  return (
    <div className={inspectorStyles.errors}>
      <Alert color="red" role="alert" title={t(`payments.services.form.${key}Title`)}>
        {t(`payments.services.form.${key}Text`)}
      </Alert>
    </div>
  )
}

interface TabsProps {
  readonly model: ServiceFormModel
  readonly service: PaymentServiceResponse | null
  readonly today: string
}

function tabOf(
  model: ServiceFormModel,
  tab: ServiceTab,
  label: string,
  panel: ReactElement,
): InspectorTab {
  const errors = model.tabErrors[tab] ?? 0
  return {
    value: tab,
    label,
    panel,
    ...(errors > 0 ? { hasError: true, count: errors } : {}),
  }
}

function FormTabs({ model, service, today }: TabsProps): ReactElement {
  const { t } = useTranslation()
  return (
    <InspectorTabs
      label={t('payments.services.form.tabs')}
      value={model.tab}
      onChange={model.setTab}
      tabs={[
        tabOf(
          model,
          ServiceTab.DATA,
          t('payments.services.tab.data'),
          <DataFields model={model} service={service} today={today} />,
        ),
        tabOf(
          model,
          ServiceTab.PROVIDER,
          t('payments.services.tab.provider'),
          <ProviderFields model={model} />,
        ),
        tabOf(
          model,
          ServiceTab.MORE,
          t('payments.services.tab.more'),
          <MoreFields model={model} />,
        ),
      ]}
    />
  )
}

interface FooterProps {
  readonly model: ServiceFormModel
  readonly onCancel: () => void
}

function FormFooter({ model, onCancel }: FooterProps): ReactElement {
  const { t } = useTranslation()
  // A new service cannot be saved while the draft is empty; an existing one while nothing changed.
  const nothingToSave = !model.dirty
  return (
    <div className={inspectorStyles.footer}>
      <div className={inspectorStyles.footerActions}>
        <Button variant="default" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={model.pending} disabled={nothingToSave || model.pending}>
          {t(model.pending ? 'payments.services.form.saving' : 'payments.services.form.save')}
        </Button>
      </div>
    </div>
  )
}

interface Leaving {
  readonly discarding: boolean
  /** A clean form closes at once; a changed one asks first. */
  readonly requestClose: () => void
  readonly stopDiscarding: () => void
  readonly leave: () => void
}

function useLeaving(
  service: PaymentServiceResponse | null,
  dirty: boolean,
  nav: ServiceNavigation,
): Leaving {
  const [discarding, setDiscarding] = useState(false)
  const leave = (): void => {
    nav.go(
      service === null
        ? { kind: ServiceTargetKind.NONE }
        : { kind: ServiceTargetKind.DETAIL, id: service.id },
    )
  }
  return {
    discarding,
    leave,
    requestClose: () => {
      if (dirty) {
        setDiscarding(true)
      } else {
        leave()
      }
    },
    stopDiscarding: () => {
      setDiscarding(false)
    },
  }
}

/**
 * The form of a service in the inspector (the whole screen on a phone), in three
 * tabs. A field with an error in another tab marks that tab with a count; a
 * failed save opens the first tab with an error. Closing a clean form asks
 * nothing; a changed one asks once.
 */
export function ServiceForm({ service, timeZone, nav }: FormProps): ReactElement {
  const { t } = useTranslation()
  const today = useBusinessDate(timeZone)
  const model = useServiceForm({
    service,
    today,
    onSaved: (saved) => {
      nav.go({ kind: ServiceTargetKind.DETAIL, id: saved.id })
    },
  })
  const closing = useLeaving(service, model.dirty, nav)
  const section = useOpenFocus()
  useDirtyReport(model.dirty, nav.setDirty)
  const title = t(
    service === null ? 'payments.services.form.newTitle' : 'payments.services.form.editTitle',
  )
  return (
    <section ref={section} tabIndex={-1} className={inspectorStyles.editor} aria-label={title}>
      <FormHeader title={title} create={service === null} onClose={closing.requestClose} />
      <form
        className={inspectorStyles.body}
        noValidate
        onSubmit={(event: SyntheticEvent) => {
          event.preventDefault()
          model.submit()
        }}
      >
        <div className={`${inspectorStyles.scroll ?? ''} ${styles.formBody ?? ''}`}>
          <FormTabs model={model} service={service} today={today} />
        </div>
        <FailureAlert failure={model.failure} />
        <FormFooter model={model} onCancel={closing.requestClose} />
      </form>
      {closing.discarding ? (
        <DiscardChangesDialog onCancel={closing.stopDiscarding} onDiscard={closing.leave} />
      ) : null}
    </section>
  )
}
