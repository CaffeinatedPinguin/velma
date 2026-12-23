import { Button, Menu } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconLock, IconLockOpen } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { privateSessionConfig } from '../../../shared/config'
import { DiscardChangesDialog, TOUCH_TARGET_REM, TooltipActionIcon } from '../../../shared/ui'
import { lock } from '../actions'
import { VaultEventKind } from '../api/vault.api'
import { extendSession, isSessionHeld } from '../session'
import type { VaultSession } from '../session'
import { useVaultSession } from '../useVaultSession'
import { UnlockDialog } from './UnlockDialog'
import { formatRemaining, useRemaining } from './useRemaining'

const ICON_SIZE = '1.125rem'

function LockedButton({ personId }: { readonly personId: string }): ReactElement {
  const { t } = useTranslation()
  const [opened, { open, close }] = useDisclosure(false)

  return (
    <>
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        size={TOUCH_TARGET_REM}
        label={t('vault.title')}
        onClick={open}
      >
        <IconLock size={ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
      {opened ? <UnlockDialog personId={personId} onClose={close} /> : null}
    </>
  )
}

interface SessionActionsProps {
  readonly minutes: number
  readonly onLock: () => void
}

function SessionActions({ minutes, onLock }: SessionActionsProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Menu.Dropdown>
      <Menu.Item onClick={extendSession}>{t('vault.extend', { count: minutes })}</Menu.Item>
      <Menu.Item onClick={onLock}>{t('vault.lock')}</Menu.Item>
    </Menu.Dropdown>
  )
}

function lockNow(): void {
  lock(VaultEventKind.LOCKED_BY_USER)
}

function useLockRequest() {
  const [confirming, setConfirming] = useState(false)

  return {
    confirming,
    dismiss: (): void => {
      setConfirming(false)
    },
    // An unsaved draft is dropped by the lock, so it is confirmed first.
    ask: (): void => {
      if (isSessionHeld()) {
        setConfirming(true)
      } else {
        lockNow()
      }
    },
  }
}

function UnlockedMenu({ session }: { readonly session: VaultSession }): ReactElement {
  const { t } = useTranslation()
  const remaining = useRemaining(session)
  const request = useLockRequest()
  const time = remaining === 0 ? t('vault.waiting') : formatRemaining(remaining)
  const ending = remaining <= privateSessionConfig.warningSeconds

  return (
    <>
      <Menu position="bottom-end" withinPortal>
        <Menu.Target>
          <Button
            variant="light"
            {...(ending ? { color: 'red' } : {})}
            leftSection={<IconLockOpen size={ICON_SIZE} aria-hidden />}
            aria-label={t('vault.remaining', { time })}
            miw={TOUCH_TARGET_REM}
            h={TOUCH_TARGET_REM}
          >
            {time}
          </Button>
        </Menu.Target>
        <SessionActions minutes={session.minutes} onLock={request.ask} />
      </Menu>
      {request.confirming ? (
        <DiscardChangesDialog onCancel={request.dismiss} onDiscard={lockNow} />
      ) : null}
    </>
  )
}

/** The entry to the private session; it looks the same whether or not anything is encrypted. */
export function LockButton({ personId }: { readonly personId: string }): ReactElement {
  const session = useVaultSession()

  return session === null ? (
    <LockedButton personId={personId} />
  ) : (
    <UnlockedMenu session={session} />
  )
}
