import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { ListMySessionsResponse, SessionResponse } from '../../../shared/api/generated/types'
import { SectionCard } from '../../../shared/ui'
import {
  useMySessions,
  useRevokeMyOtherSessions,
  useRevokeMySession,
} from '../api/sessions.queries'
import { SessionsStatus } from '../model'
import type { SessionSummary } from '../model'
import { SessionsView } from './SessionsView'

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

interface SessionsScreenProps {
  // The person's time zone (ADR 0008); until `me` is known there is nothing to format.
  readonly timeZone: string | undefined
}

// A 401 from the session list or a revocation mutation is handled once by the
// query client, which sends the person back to the login screen.
export function SessionsScreen({ timeZone }: SessionsScreenProps): ReactElement {
  const { t } = useTranslation()
  const sessions = useMySessions()
  const revokeSession = useRevokeMySession()
  const revokeOthers = useRevokeMyOtherSessions()

  return (
    <SectionCard heading={t('sessions.heading')}>
      <SessionsView
        showHeading={false}
        status={timeZone === undefined ? SessionsStatus.LOADING : statusOf(sessions)}
        timeZone={timeZone ?? ''}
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
    </SectionCard>
  )
}
