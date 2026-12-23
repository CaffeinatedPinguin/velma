import { Alert, Badge, Button, Group, Skeleton, Stack, Text, Title, Tooltip } from '@mantine/core'
import { IconDeviceDesktop, IconDeviceMobile } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatSessionTime } from '../format'
import { SectionFooter, TOOLTIP_EVENTS, TOUCH_TARGET_REM } from '../../../shared/ui'
import { SessionsStatus } from '../model'
import type { SessionSummary, SessionsViewProps } from '../model'
import { describeAgent, isPhoneAgent } from '../userAgent'
import styles from './sessions.module.css'

interface SessionRowProps {
  readonly session: SessionSummary
  readonly timeZone: string
  readonly onEnd: (id: string) => void
}

function DeviceIcon({ userAgent }: { readonly userAgent: string }): ReactElement {
  const { t } = useTranslation()
  const phone = isPhoneAgent(userAgent)
  const label = phone ? t('sessions.phone') : t('sessions.computer')
  const Icon = phone ? IconDeviceMobile : IconDeviceDesktop

  return (
    <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow>
      <span className={styles.device} role="img" aria-label={label}>
        <Icon size="1.125rem" aria-hidden />
      </span>
    </Tooltip>
  )
}

function SessionMeta({ session, timeZone }: Omit<SessionRowProps, 'onEnd'>): ReactElement {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? i18n.language

  return (
    <div className={styles.meta}>
      <span>{t('sessions.ipAddress', { ip: session.ipAddress })}</span>
      <span>
        {t('sessions.lastUsedAt', {
          time: formatSessionTime(session.lastUsedAt, locale, timeZone),
        })}
      </span>
      <span>
        {t('sessions.createdAt', {
          time: formatSessionTime(session.createdAt, locale, timeZone),
        })}
      </span>
    </div>
  )
}

function SessionRow({ session, timeZone, onEnd }: SessionRowProps): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={styles.session}>
      <DeviceIcon userAgent={session.userAgent} />
      <div className={styles.details}>
        <Group gap="xs">
          <Text
            fw={600}
            size="sm"
            title={session.userAgent}
            style={{ minWidth: 0, overflowWrap: 'anywhere' }}
          >
            {describeAgent(session.userAgent)}
          </Text>
          {session.current ? <Badge color="green">{t('sessions.current')}</Badge> : null}
        </Group>
        <SessionMeta session={session} timeZone={timeZone} />
      </div>
      {session.current ? null : (
        <Button
          variant="subtle"
          color="red"
          className={styles.end}
          onClick={() => {
            onEnd(session.id)
          }}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('sessions.end')}
        </Button>
      )}
    </div>
  )
}

interface SessionListProps {
  readonly sessions: readonly SessionSummary[]
  readonly timeZone: string
  readonly onEndSession: (id: string) => void
  readonly onEndOtherSessions: () => void
}

function SessionList({
  sessions,
  timeZone,
  onEndSession,
  onEndOtherSessions,
}: SessionListProps): ReactElement {
  const { t } = useTranslation()
  const others = sessions.filter((session) => !session.current).length

  return (
    <>
      {sessions.map((session) => (
        <SessionRow key={session.id} session={session} timeZone={timeZone} onEnd={onEndSession} />
      ))}
      <SectionFooter>
        <Text size="xs" c="dimmed" mr="auto">
          {others === 0 ? t('sessions.onlyCurrent') : t('sessions.others', { count: others })}
        </Text>
        {others === 0 ? null : (
          <Button
            variant="outline"
            color="red"
            onClick={onEndOtherSessions}
            style={{ minHeight: TOUCH_TARGET_REM }}
          >
            {t('sessions.endOthers')}
          </Button>
        )}
      </SectionFooter>
    </>
  )
}

function LoadingState(): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="sm" aria-busy="true" p="md">
      <Text c="dimmed">{t('sessions.loading')}</Text>
      <Skeleton height="1rem" width="60%" />
      <Skeleton height="1rem" width="35%" />
    </Stack>
  )
}

interface ErrorStateProps {
  readonly onRetry?: (() => void) | undefined
}

function ErrorState({ onRetry }: ErrorStateProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red" title={t('sessions.error')} m="md">
      <Button
        variant="default"
        onClick={() => {
          onRetry?.()
        }}
        style={{ minHeight: TOUCH_TARGET_REM }}
      >
        {t('common.tryAgain')}
      </Button>
    </Alert>
  )
}

function SessionsContent(props: SessionsViewProps): ReactElement {
  if (props.status === SessionsStatus.LOADING) {
    return <LoadingState />
  }

  if (props.status === SessionsStatus.ERROR) {
    return <ErrorState onRetry={props.onRetry} />
  }

  return (
    <SessionList
      sessions={props.sessions ?? []}
      timeZone={props.timeZone}
      onEndSession={props.onEndSession}
      onEndOtherSessions={props.onEndOtherSessions}
    />
  )
}

export function SessionsView(props: SessionsViewProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="0">
      {props.showHeading === false ? null : <Title order={2}>{t('sessions.heading')}</Title>}
      <SessionsContent {...props} />
    </Stack>
  )
}
