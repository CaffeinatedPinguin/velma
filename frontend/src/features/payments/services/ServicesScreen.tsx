import { Button, Stack } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBusinessDate } from '../../../shared/date'
import {
  ChoiceSegmentedControl,
  DiscardChangesDialog,
  inspectorStyles,
  PageHeader,
  TooltipActionIcon,
  TOUCH_TARGET_REM,
} from '../../../shared/ui'
import { ServiceListState } from './api/services.api'
import { usePaymentServices } from './api/services.queries'
import { NO_FILTERS } from './filters'
import { ServiceInspector } from './ServiceInspector'
import { ServicesList } from './ServicesList'
import { ServiceTargetKind } from './model'
import type { ServiceTarget } from './model'
import { useServiceNavigation } from './useServiceNavigation'
import type { ServiceNavigation } from './useServiceNavigation'
import styles from './services.module.css'

interface ServicesScreenProps {
  /** The IANA zone of the person; "today" for the days to a due date is its calendar date. */
  readonly timeZone: string
  /** What the address asks for: the list alone, a new service, or one service. */
  readonly target: ServiceTarget
}

function selectedIdOf(target: ServiceTarget): string | null {
  return target.kind === ServiceTargetKind.DETAIL || target.kind === ServiceTargetKind.EDIT
    ? target.id
    : null
}

function ServicesHeader({
  state,
  onAdd,
}: {
  readonly state: ServiceListState
  readonly onAdd: () => void
}): ReactElement {
  const { t } = useTranslation()
  const count = usePaymentServices(state).data?.length
  const meta =
    count === undefined ? null : t(`payments.services.count.${state.toLowerCase()}`, { count })
  return (
    <PageHeader
      title={t('payments.services.title')}
      meta={meta}
      action={
        <Button visibleFrom="sm" leftSection={<IconPlus size="1rem" aria-hidden />} onClick={onAdd}>
          {t('payments.services.add')}
        </Button>
      }
      titleAction={
        <span className={styles.phoneAdd}>
          <TooltipActionIcon
            variant="subtle"
            color="gray"
            size={TOUCH_TARGET_REM}
            label={t('payments.services.add')}
            onClick={onAdd}
          >
            <IconPlus size="1.25rem" aria-hidden />
          </TooltipActionIcon>
        </span>
      }
    />
  )
}

interface MainProps {
  readonly timeZone: string
  readonly target: ServiceTarget
  readonly nav: ServiceNavigation
}

function ServicesMain({ timeZone, target, nav }: MainProps): ReactElement {
  const { t } = useTranslation()
  const today = useBusinessDate(timeZone)
  const [state, setState] = useState<ServiceListState>(ServiceListState.ACTIVE)
  const [filters, setFilters] = useState(NO_FILTERS)
  const add = (): void => {
    nav.open({ kind: ServiceTargetKind.NEW })
  }
  return (
    <Stack gap="md">
      <ServicesHeader state={state} onAdd={add} />
      <ChoiceSegmentedControl<ServiceListState>
        label={t('payments.services.status.label')}
        value={state}
        options={[
          { value: ServiceListState.ACTIVE, label: t('payments.services.status.active') },
          { value: ServiceListState.ENDED, label: t('payments.services.status.ended') },
          { value: ServiceListState.ALL, label: t('payments.services.status.all') },
        ]}
        onChange={setState}
      />
      <ServicesList
        state={state}
        today={today}
        selectedId={selectedIdOf(target)}
        filters={filters}
        onFilters={setFilters}
        onAdd={add}
        onOpen={(service) => {
          nav.open({ kind: ServiceTargetKind.DETAIL, id: service.id })
        }}
      />
    </Stack>
  )
}

/**
 * The services: one table and the details or the form in the inspector on the
 * right (the whole screen on a phone). Opening another row over a changed draft
 * asks once; closing a clean form asks nothing.
 */
export function ServicesScreen({ timeZone, target }: ServicesScreenProps): ReactElement {
  const nav = useServiceNavigation(target)
  const open = target.kind !== ServiceTargetKind.NONE
  return (
    <div className={inspectorStyles.layout} data-editor-open={open ? true : undefined}>
      <div className={inspectorStyles.content}>
        <ServicesMain timeZone={timeZone} target={target} nav={nav} />
      </div>
      {open ? (
        <div className={inspectorStyles.panel}>
          <ServiceInspector target={target} timeZone={timeZone} nav={nav} />
        </div>
      ) : null}
      {nav.asking ? <DiscardChangesDialog onCancel={nav.cancel} onDiscard={nav.confirm} /> : null}
    </div>
  )
}
