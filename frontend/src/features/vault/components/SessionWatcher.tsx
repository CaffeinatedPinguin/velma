import { Button, Paper, Text } from '@mantine/core'
import { useInterval } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { privateSessionConfig } from '../../../shared/config'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { lock } from '../actions'
import { VaultEventKind } from '../api/vault.api'
import { closeSession, currentSession, extendSession, isSessionHeld } from '../session'
import { useVaultSession } from '../useVaultSession'
import styles from './vault.module.css'
import { formatRemaining, TICK_MS, useRemaining } from './useRemaining'

/**
 * Looks at the store every second rather than at the countdown: releasing a held
 * draft changes neither the session nor the remaining time.
 */
function useLockOnTimeout(): void {
  const { start, stop } = useInterval(() => {
    const open = currentSession()

    if (open !== null && Date.now() >= open.expiresAt && !isSessionHeld()) {
      lock(VaultEventKind.LOCKED_BY_TIMEOUT)
    }
  }, TICK_MS)

  useEffect(() => {
    start()

    return stop
  }, [start, stop])
}

/**
 * Ends the session when its time is over, when another person signs in and when
 * the signed-in shell goes away; warns in the last part of the time.
 */
export function SessionWatcher({
  personId,
}: {
  readonly personId: string | undefined
}): ReactElement | null {
  const { t } = useTranslation()
  const session = useVaultSession()
  const remaining = useRemaining(session)
  const foreign = session !== null && personId !== undefined && session.personId !== personId

  useLockOnTimeout()
  useEffect(() => {
    if (foreign) {
      closeSession()
    }
  }, [foreign])
  useEffect(() => closeSession, [])

  if (session === null || remaining > privateSessionConfig.warningSeconds) {
    return null
  }

  return <ExpiryNotice text={t('vault.endsIn', { time: formatRemaining(remaining) })} />
}

function ExpiryNotice({ text }: { readonly text: string }): ReactElement {
  const { t } = useTranslation()

  return (
    <Paper withBorder shadow="md" className={styles.notice} role="status">
      <Text size="sm">{text}</Text>
      <Button mih={TOUCH_TARGET_REM} onClick={extendSession}>
        {t('vault.extendShort')}
      </Button>
    </Paper>
  )
}
