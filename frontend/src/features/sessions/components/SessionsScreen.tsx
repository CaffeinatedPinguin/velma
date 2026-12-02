import type { UseQueryResult } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { useEffect } from 'react'
import { isUnauthorizedException } from '../../../shared/api'
import type { ListMySessionsResponse, SessionResponse } from '../../../shared/api/generated/types'
import { RoutePath } from '../../../shared/routing/paths'
import {
  useMySessions,
  useRevokeMyOtherSessions,
  useRevokeMySession,
} from '../api/sessions.queries'
import { SessionsStatus } from '../model'
import type { SessionSummary } from '../model'
import { SessionsView } from './SessionsView'

// The profile time zone arrives in stage 1d; until then the browser zone is the
// only one available for formatting session timestamps (ADR 0008).
const TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone

function statusOf(query: UseQueryResult<ListMySessionsResponse>): SessionsStatus {
  if (query.isPending) {
    return SessionsStatus.LOADING
  }
  if (query.isError) {
    return SessionsStatus.ERROR
  }
  return SessionsStatus.READY
}

function toSummary(session: SessionResponse): SessionSummary {
  return {
    id: session.id ?? '',
    createdAt: session.createdAt ?? '',
    lastUsedAt: session.lastUsedAt ?? '',
    ipAddress: session.ipAddress ?? '',
    userAgent: session.userAgent ?? '',
    current: session.current === true,
  }
}

export function SessionsScreen(): ReactElement {
  const navigate = useNavigate()
  const sessions = useMySessions()
  const revokeSession = useRevokeMySession()
  const revokeOthers = useRevokeMyOtherSessions()
  const unauthorized =
    isUnauthorizedException(sessions.error) ||
    isUnauthorizedException(revokeSession.error) ||
    isUnauthorizedException(revokeOthers.error)

  // A 401 means the current session ended; the guard cannot help once the
  // screen is already mounted, so it takes the same route to the login screen.
  useEffect(() => {
    if (unauthorized) {
      void navigate({
        to: RoutePath.LOGIN,
        search: { redirectTo: RoutePath.SESSIONS, expired: '1' },
      })
    }
  }, [navigate, unauthorized])

  return (
    <SessionsView
      status={statusOf(sessions)}
      timeZone={TIME_ZONE}
      sessions={sessions.data?.map(toSummary) ?? []}
      onEndSession={(id) => {
        revokeSession.mutate(id)
      }}
      onEndOtherSessions={() => {
        revokeOthers.mutate()
      }}
      onRetry={() => {
        void sessions.refetch()
      }}
    />
  )
}
