import { Button, VisuallyHidden } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useBusinessDate } from '../../../shared/date'
import { AppDialog, DiscardChangesDialog, MOBILE_QUERY, PageHeader } from '../../../shared/ui'
import { GoneNotice } from './GoneNotice'
import { isComplete, OutcomeKind, positionOf, summaryOf } from './queueModel'
import type { QueueItem } from './queueModel'
import { SessionEnd } from './SessionEnd'
import { SettleQueue } from './SettleQueue'
import { SettleStep } from './SettleStep'
import { SettleStepper } from './SettleStepper'
import { useSettleSession } from './useSettleSession'
import type { SettleSession as Session } from './useSettleSession'
import styles from './settle.module.css'

interface SettleSessionProps {
  /** The queue as it was when the session opened; later changes of the month never reach it. */
  readonly items: readonly QueueItem[]
  readonly timeZone: string
  /** Back to the month view with the filters the session was opened with. */
  readonly onClose: () => void
}

function StepArea(props: {
  readonly session: Session
  readonly timeZone: string
}): ReactElement | null {
  const { session } = props
  const { state } = session
  const current = state.current === null ? undefined : state.items[state.current]

  if (current === undefined) {
    return null
  }

  if (state.notice !== null) {
    const next = state.notice.next === null ? null : (state.items[state.notice.next] ?? null)

    return (
      <section className={styles.card} aria-label={current.title}>
        <GoneNotice
          item={current}
          details={state.notice.details}
          timeZone={props.timeZone}
          left={state.remaining.length}
          next={next}
          onNext={session.advance}
        />
      </section>
    )
  }

  return <SettleStep key={current.id} item={current} timeZone={props.timeZone} session={session} />
}

/** The line a screen reader hears when the step changes. */
function Announcement({ session }: { readonly session: Session }): ReactElement {
  const { t } = useTranslation()
  const { state } = session
  const current = state.current === null ? undefined : state.items[state.current]

  return (
    <VisuallyHidden role="status" aria-live="polite">
      {current === undefined
        ? null
        : t('payments.settle.announce', {
            position: positionOf(state),
            total: state.total,
            title: current.title,
          })}
    </VisuallyHidden>
  )
}

function Header(props: { readonly session: Session; readonly onFinish: () => void }): ReactElement {
  const { t } = useTranslation()
  const { state } = props.session
  const settled = summaryOf(state)[OutcomeKind.SETTLED].count

  return (
    <PageHeader
      title={t('payments.settle.title')}
      meta={t('payments.settle.meta', {
        position: positionOf(state),
        total: state.total,
        settled,
      })}
      action={
        <Button variant="default" onClick={props.onFinish}>
          {t('payments.settle.finish')}
        </Button>
      }
    />
  )
}

function QueueSheet(props: {
  readonly open: boolean
  readonly onClose: () => void
  readonly children: ReactElement
}): ReactElement | null {
  const { t } = useTranslation()

  return props.open ? (
    <AppDialog title={t('payments.settle.queue.title')} onClose={props.onClose}>
      {props.children}
    </AppDialog>
  ) : null
}

/** Opening another step: over typed data it asks once, and the phone's queue sheet closes. */
function useQueueNavigation(session: Session): {
  readonly go: (id: string) => void
  readonly sheet: boolean
  readonly setSheet: (open: boolean) => void
} {
  const [sheet, setSheet] = useState(false)

  return {
    sheet,
    setSheet,
    go: (id) => {
      setSheet(false)
      session.leave(() => {
        session.jump(id)
      })
    },
  }
}

function LeaveQuestion({ session }: { readonly session: Session }): ReactElement | null {
  return session.asking ? (
    <DiscardChangesDialog onCancel={session.cancel} onDiscard={session.confirm} />
  ) : null
}

function Top(props: {
  readonly session: Session
  readonly isPhone: boolean
  readonly onGo: (id: string) => void
  readonly onOpenQueue: () => void
  readonly onFinish: () => void
}): ReactElement {
  return (
    <>
      <Header session={props.session} onFinish={props.onFinish} />
      <SettleStepper
        state={props.session.state}
        isPhone={props.isPhone}
        onGo={props.onGo}
        onOpenQueue={props.onOpenQueue}
      />
    </>
  )
}

function Body(props: {
  readonly session: Session
  readonly timeZone: string
  readonly onClose: () => void
}): ReactElement {
  const { session } = props
  const today = useBusinessDate(props.timeZone)
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const { go, sheet, setSheet } = useQueueNavigation(session)
  const queue = <SettleQueue state={session.state} today={today} onJump={go} />

  return (
    <div className={styles.wrap}>
      <Top
        session={session}
        isPhone={isPhone}
        onGo={go}
        onOpenQueue={() => {
          setSheet(true)
        }}
        onFinish={() => {
          session.leave(props.onClose)
        }}
      />
      <div className={styles.split}>
        <StepArea session={session} timeZone={props.timeZone} />
        {isPhone ? null : queue}
      </div>
      <QueueSheet
        open={isPhone && sheet}
        onClose={() => {
          setSheet(false)
        }}
      >
        {queue}
      </QueueSheet>
      <Announcement session={session} />
      <LeaveQuestion session={session} />
    </div>
  )
}

/**
 * The settle session: the progress above, the step beside the queue (a sheet
 * opened by the counter on a phone). The queue lives in this component's state.
 */
export function SettleSession({ items, timeZone, onClose }: SettleSessionProps): ReactElement {
  const session = useSettleSession(items)

  if (isComplete(session.state)) {
    return <SessionEnd state={session.state} onBack={onClose} />
  }

  return <Body session={session} timeZone={timeZone} onClose={onClose} />
}
