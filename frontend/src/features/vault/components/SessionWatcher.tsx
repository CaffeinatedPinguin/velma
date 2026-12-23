import { Button, Paper, Text } from '@mantine/core'
import type { ReactElement } from 'react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { privateSessionConfig } from '../../../shared/config'
import { TOUCH_TARGET_REM } from '../../../shared/ui'
import { lock } from '../actions'
import { VaultEventKind } from '../api/vault.api'
import { closeSession, extendSession, isSessionHeld } from '../session'
import { useVaultSession } from '../useVaultSession'
import styles from './vault.module.css'
import { formatRemaining, useRemaining } from './useRemaining'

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

  useEffect(() => {
    // Read the store, not the tick: a held draft releases between two ticks.
    if (session !== null && remaining === 0 && !isSessionHeld()) {
      lock(VaultEventKind.LOCKED_BY_TIMEOUT)
    }
  }, [session, remaining])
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
