import type { UseQueryResult } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toApiException } from '../../shared/api'
import { ErrorCode } from '../../shared/api/generated/enums'
import type { GetNotificationSettingsResponse } from '../../shared/api/generated/types'
import {
  useDeletePushoverSettings,
  useNotificationSettings,
  useSavePushoverSettings,
  useTestPushover,
} from './api/notificationSettings.queries'
import { PushoverStatus } from './model'
import type {
  PushoverActionsModel,
  PushoverFormModel,
  PushoverModel,
  PushoverNotice,
} from './model'

// The codes with their own sentence; anything else falls back to the caller's
// generic text, because a screen shows most failures as one sentence (ADR 0004).
const ERROR_KEYS: Readonly<Partial<Record<ErrorCode, string>>> = {
  [ErrorCode.NOTIFICATION_ENCRYPTION_UNAVAILABLE]:
    'notifications.error.notification_encryption_unavailable',
  [ErrorCode.PUSHOVER_NOT_CONFIGURED]: 'notifications.error.pushover_not_configured',
  [ErrorCode.PUSHOVER_TEST_FAILED]: 'notifications.error.pushover_test_failed',
}

function errorKey(error: unknown, fallback: string): string {
  return ERROR_KEYS[toApiException(error).code] ?? fallback
}

function hasSettings(
  data: GetNotificationSettingsResponse | null | undefined,
): data is GetNotificationSettingsResponse {
  return data !== undefined && data !== null
}

function statusOf(query: UseQueryResult<GetNotificationSettingsResponse>): PushoverStatus {
  if (query.isPending) {
    return PushoverStatus.LOADING
  }

  if (query.isError || !hasSettings(query.data)) {
    return PushoverStatus.ERROR
  }

  return PushoverStatus.READY
}

interface NoticeApi {
  readonly notice: PushoverNotice | null
  readonly clear: () => void
  readonly showSuccess: (text: string) => void
  readonly showError: (text: string) => void
}

function useNotice(): NoticeApi {
  const [notice, setNotice] = useState<PushoverNotice | null>(null)

  return {
    notice,
    clear: () => {
      setNotice(null)
    },
    showSuccess: (text) => {
      setNotice({ text, error: false })
    },
    showError: (text) => {
      setNotice({ text, error: true })
    },
  }
}

function useForm(available: boolean, notice: NoticeApi): PushoverFormModel {
  const { t } = useTranslation()
  const save = useSavePushoverSettings()
  const [draft, setDraft] = useState({ applicationToken: '', userKey: '' })
  const empty = draft.applicationToken.trim() === '' || draft.userKey.trim() === ''

  return {
    applicationToken: draft.applicationToken,
    userKey: draft.userKey,
    saving: save.isPending,
    saveDisabled: !available || save.isPending || empty,
    setApplicationToken: (value) => {
      setDraft((current) => ({ ...current, applicationToken: value }))
    },
    setUserKey: (value) => {
      setDraft((current) => ({ ...current, userKey: value }))
    },
    save: () => {
      notice.clear()
      save.mutate(draft, {
        onSuccess: () => {
          // The server never returns the keys, so the fields start empty again.
          setDraft({ applicationToken: '', userKey: '' })
          notice.showSuccess(t('notifications.pushover.saved'))
        },
        onError: (error) => {
          notice.showError(t(errorKey(error, 'notifications.pushover.saveError')))
        },
      })
    },
  }
}

function useActions(notice: NoticeApi): PushoverActionsModel {
  const { t } = useTranslation()
  const test = useTestPushover()
  const remove = useDeletePushoverSettings()
  const [confirming, setConfirming] = useState(false)

  return {
    testing: test.isPending,
    deleting: remove.isPending,
    confirming,
    sendTest: () => {
      notice.clear()
      test.mutate(undefined, {
        onSuccess: () => {
          notice.showSuccess(t('notifications.pushover.testSent'))
        },
        onError: (error) => {
          notice.showError(t(errorKey(error, 'notifications.pushover.testError')))
        },
      })
    },
    askRemove: () => {
      notice.clear()
      setConfirming(true)
    },
    cancelRemove: () => {
      setConfirming(false)
    },
    remove: () => {
      remove.mutate(undefined, {
        onSuccess: () => {
          setConfirming(false)
        },
        onError: (error) => {
          setConfirming(false)
          notice.showError(t(errorKey(error, 'notifications.pushover.deleteError')))
        },
      })
    },
  }
}

export function usePushoverSettings(): PushoverModel {
  const settings = useNotificationSettings()
  const notice = useNotice()
  const data = hasSettings(settings.data) ? settings.data : null
  const available = data?.available === true
  const form = useForm(available, notice)
  const actions = useActions(notice)

  return {
    status: statusOf(settings),
    available,
    configured: data?.configured === true,
    notice: notice.notice,
    ...form,
    ...actions,
    retry: () => {
      void settings.refetch()
    },
  }
}
