import { Button } from '@mantine/core'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { TooltipActionIcon, TOUCH_TARGET_REM } from '../../../shared/ui'
import { neighbourOf, positionOf, segmentsOf } from './queueModel'
import type { QueueState } from './queueModel'
import styles from './settle.module.css'

interface SettleStepperProps {
  readonly state: QueueState
  readonly isPhone: boolean
  readonly onGo: (id: string) => void
  readonly onOpenQueue: () => void
}

function Arrow(props: {
  readonly direction: -1 | 1
  readonly state: QueueState
  readonly onGo: (id: string) => void
}): ReactElement {
  const { t } = useTranslation()
  const target = neighbourOf(props.state, props.direction)
  const previous = props.direction === -1
  const Icon = previous ? IconChevronLeft : IconChevronRight

  return (
    <TooltipActionIcon
      variant="subtle"
      color="gray"
      size={TOUCH_TARGET_REM}
      label={t(previous ? 'payments.settle.stepper.previous' : 'payments.settle.stepper.next')}
      disabled={target === null}
      onClick={() => {
        if (target !== null) {
          props.onGo(target)
        }
      }}
    >
      <Icon size="1.125rem" aria-hidden />
    </TooltipActionIcon>
  )
}

/** The bar above the step: arrows, one segment per item and the "3 z 9" counter (the queue sheet on a phone). */
export function SettleStepper({
  state,
  isPhone,
  onGo,
  onOpenQueue,
}: SettleStepperProps): ReactElement {
  const { t } = useTranslation()
  const values = { position: positionOf(state), total: state.total }

  return (
    <div className={styles.stepper}>
      <Arrow direction={-1} state={state} onGo={onGo} />
      <div
        className={styles.segments}
        role="progressbar"
        aria-label={t('payments.settle.stepper.label')}
        aria-valuemin={0}
        aria-valuemax={state.total}
        aria-valuenow={state.done.length}
        aria-valuetext={t('payments.settle.stepper.counter', values)}
      >
        {segmentsOf(state).map((segment, index) => (
          <span key={index} className={styles.segment} data-state={segment} />
        ))}
      </div>
      <Arrow direction={1} state={state} onGo={onGo} />
      {isPhone ? (
        <Button
          variant="default"
          onClick={onOpenQueue}
          aria-label={t('payments.settle.stepper.openQueue', values)}
        >
          {t('payments.settle.stepper.counter', values)}
        </Button>
      ) : (
        <span className={styles.counter}>{t('payments.settle.stepper.counter', values)}</span>
      )}
    </div>
  )
}
