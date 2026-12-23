import { Alert, Button, Skeleton, Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { IconPlus } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { useBusinessDate } from '../../../shared/date'
import {
  ChoiceSegmentedControl,
  DiscardChangesDialog,
  EmptyState,
  inspectorStyles,
  PageHeader,
  TooltipActionIcon,
  TOUCH_TARGET_REM,
} from '../../../shared/ui'
import { usePaymentMethods } from './api/methods.queries'
import { MethodInspector } from './MethodInspector'
import { MethodEditor } from './MethodEditor'
import { MethodsTable } from './MethodsTable'
import { MethodStatus, MethodTargetKind } from './model'
import type { MethodTarget } from './model'
import { useMethodModes } from './useMethodModes'
import type { MethodModes } from './useMethodModes'
import styles from './methods.module.css'

interface MethodsScreenProps {
  /** The IANA zone of the person; "today" for the expiry warnings is its calendar date. */
  readonly timeZone: string
}

const SKELETON_ROWS = 4

function LoadingRows(): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="xs" aria-busy="true" aria-label={t('payments.methods.loading')}>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Skeleton key={index} height="2.75rem" />
      ))}
    </Stack>
  )
}

function LoadFailure({ onRetry }: { readonly onRetry: () => void }): ReactElement {
  const { t } = useTranslation()
  return (
    <Alert color="red" role="alert" title={t('payments.methods.loadError')}>
      <Button variant="default" onClick={onRetry}>
        {t('payments.methods.retry')}
      </Button>
    </Alert>
  )
}

interface EmptyProps {
  readonly retired: boolean
  readonly onAdd: () => void
}

function EmptyMethods({ retired, onAdd }: EmptyProps): ReactElement {
  const { t } = useTranslation()
  if (retired) {
    return (
      <EmptyState
        title={t('payments.methods.empty.retiredTitle')}
        message={t('payments.methods.empty.retiredMessage')}
      />
    )
  }
  return (
    <EmptyState
      title={t('payments.methods.empty.title')}
      message={t('payments.methods.empty.message')}
    >
      <Button onClick={onAdd} style={{ alignSelf: 'center' }}>
        {t('payments.methods.add')}
      </Button>
    </EmptyState>
  )
}

interface ListProps {
  readonly status: MethodStatus
  readonly today: string
  readonly timeZone: string
  readonly modes: MethodModes
}

function selectedIdOf(target: MethodTarget | null): string | null {
  return target?.kind === MethodTargetKind.EDIT ? target.id : null
}

function MethodsList({ status, today, timeZone, modes }: ListProps): ReactElement {
  const retired = status === MethodStatus.RETIRED
  const query = usePaymentMethods(retired)
  if (query.isPending) {
    return <LoadingRows />
  }
  if (query.isError) {
    return (
      <LoadFailure
        onRetry={() => {
          void query.refetch()
        }}
      />
    )
  }
  if (query.data.length === 0) {
    return (
      <EmptyMethods
        retired={retired}
        onAdd={() => {
          modes.openTarget({ kind: MethodTargetKind.NEW })
        }}
      />
    )
  }
  return (
    <MethodsTable
      methods={query.data}
      today={today}
      timeZone={timeZone}
      selectedId={selectedIdOf(modes.open)}
      onOpen={(method) => {
        modes.openTarget({ kind: MethodTargetKind.EDIT, id: method.id })
      }}
    />
  )
}

interface HeaderProps {
  readonly status: MethodStatus
  readonly onAdd: () => void
}

function MethodsHeader({ status, onAdd }: HeaderProps): ReactElement {
  const { t } = useTranslation()
  const retired = status === MethodStatus.RETIRED
  const count = usePaymentMethods(retired).data?.length
  const meta =
    count === undefined
      ? null
      : t(retired ? 'payments.methods.count.retired' : 'payments.methods.count.active', { count })
  return (
    <PageHeader
      title={t('payments.methods.title')}
      meta={meta}
      action={
        <Button visibleFrom="sm" leftSection={<IconPlus size="1rem" aria-hidden />} onClick={onAdd}>
          {t('payments.methods.add')}
        </Button>
      }
      titleAction={
        <span className={styles.phoneAdd}>
          <TooltipActionIcon
            variant="subtle"
            color="gray"
            size={TOUCH_TARGET_REM}
            label={t('payments.methods.add')}
            onClick={onAdd}
          >
            <IconPlus size="1.25rem" aria-hidden />
          </TooltipActionIcon>
        </span>
      }
    />
  )
}

function MethodsMain({
  timeZone,
  modes,
}: MethodsScreenProps & { modes: MethodModes }): ReactElement {
  const { t } = useTranslation()
  const today = useBusinessDate(timeZone)
  const [status, setStatus] = useState<MethodStatus>(MethodStatus.ACTIVE)
  const add = (): void => {
    modes.openTarget({ kind: MethodTargetKind.NEW })
  }
  return (
    <Stack gap="md">
      <MethodsHeader status={status} onAdd={add} />
      <ChoiceSegmentedControl<MethodStatus>
        label={t('payments.methods.status.label')}
        value={status}
        options={[
          { value: MethodStatus.ACTIVE, label: t('payments.methods.status.active') },
          { value: MethodStatus.RETIRED, label: t('payments.methods.status.retired') },
        ]}
        onChange={setStatus}
      />
      <MethodsList status={status} today={today} timeZone={timeZone} modes={modes} />
    </Stack>
  )
}

function Inspector({ modes }: { readonly modes: MethodModes }): ReactElement | null {
  const open = modes.open
  if (open === null) {
    return null
  }
  return (
    <div className={inspectorStyles.panel}>
      {open.kind === MethodTargetKind.NEW ? (
        <MethodEditor
          key="new"
          method={null}
          onClose={modes.close}
          onDirtyChange={modes.setDirty}
        />
      ) : (
        <MethodInspector
          key={open.id}
          methodId={open.id}
          onClose={modes.close}
          onDirtyChange={modes.setDirty}
        />
      )}
    </div>
  )
}

/**
 * The payment methods: one table and the form in the inspector on the right (the
 * whole screen on a phone). Opening another row or "Dodaj metodę" over a changed
 * draft asks once; over a clean draft it switches at once.
 */
export function MethodsScreen({ timeZone }: MethodsScreenProps): ReactElement {
  const modes = useMethodModes()
  return (
    <div
      className={inspectorStyles.layout}
      data-editor-open={modes.open === null ? undefined : true}
    >
      <div className={inspectorStyles.content}>
        <MethodsMain timeZone={timeZone} modes={modes} />
      </div>
      <Inspector modes={modes} />
      {modes.pendingSwitch ? (
        <DiscardChangesDialog onCancel={modes.cancelSwitch} onDiscard={modes.confirmSwitch} />
      ) : null}
    </div>
  )
}
