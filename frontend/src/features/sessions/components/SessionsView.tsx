import {
  Alert,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { formatSessionTime } from '../format'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { SessionsStatus } from '../model'
import type { SessionSummary, SessionsViewProps } from '../model'

interface SessionRowProps {
  readonly session: SessionSummary
  readonly timeZone: string
  readonly onEnd: (id: string) => void
}

interface UserAgentTextProps {
  readonly userAgent: string
}

function UserAgentText({ userAgent }: UserAgentTextProps): ReactElement {
  return (
    <Text fw={500} style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
      {userAgent}
    </Text>
  )
}

function SessionRow({ session, timeZone, onEnd }: SessionRowProps): ReactElement {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage ?? i18n.language

  return (
    <Stack gap={4}>
      <Group justify="space-between" wrap="wrap" align="flex-start">
        <Group gap="xs">
          <UserAgentText userAgent={session.userAgent} />
          {session.current ? <Badge>{t('sessions.current')}</Badge> : null}
        </Group>
        {session.current ? null : (
          <Button
            variant="outline"
            color="red"
            onClick={() => {
              onEnd(session.id)
            }}
            style={{ minHeight: TOUCH_TARGET_REM }}
          >
            {t('sessions.end')}
          </Button>
        )}
      </Group>
      <Text size="sm" c="dimmed">
        {t('sessions.ipAddress', { ip: session.ipAddress })}
      </Text>
      <Text size="sm" c="dimmed">
        {t('sessions.createdAt', {
          time: formatSessionTime(session.createdAt, locale, timeZone),
        })}
      </Text>
      <Text size="sm" c="dimmed">
        {t('sessions.lastUsedAt', {
          time: formatSessionTime(session.lastUsedAt, locale, timeZone),
        })}
      </Text>
    </Stack>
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
  const hasOtherSessions = sessions.some((session) => !session.current)

  return (
    <Stack gap="sm">
      {sessions.map((session, index) => (
        <Box key={session.id}>
          {index > 0 ? <Divider /> : null}
          <SessionRow session={session} timeZone={timeZone} onEnd={onEndSession} />
        </Box>
      ))}
      {hasOtherSessions ? (
        <Button
          variant="outline"
          color="red"
          onClick={onEndOtherSessions}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('sessions.endOthers')}
        </Button>
      ) : (
        <Text size="sm" c="dimmed">
          {t('sessions.onlyCurrent')}
        </Text>
      )}
    </Stack>
  )
}

function LoadingState(): ReactElement {
  const { t } = useTranslation()
  return (
    <Stack gap="sm" aria-busy="true">
      <Text c="dimmed">{t('sessions.loading')}</Text>
      <Skeleton height="2rem" />
      <Skeleton height="2rem" />
    </Stack>
  )
}

interface ErrorStateProps {
  readonly onRetry?: (() => void) | undefined
}

function ErrorState({ onRetry }: ErrorStateProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Alert color="red" title={t('sessions.error')}>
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
    <Stack gap="md">
      {props.showHeading === false ? null : <Title order={2}>{t('sessions.heading')}</Title>}
      <SessionsContent {...props} />
    </Stack>
  )
}
