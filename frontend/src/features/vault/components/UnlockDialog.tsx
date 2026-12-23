import { Alert, Skeleton } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog } from '../../../shared/ui'
import { useStoredKey } from '../api/vault.queries'
import { isCryptoAvailable } from '../crypto'
import { SetPasswordForm } from './SetPasswordForm'
import { UnlockForm } from './UnlockForm'

interface UnlockDialogProps {
  readonly personId: string
  readonly onClose: () => void
}

function UnlockBody({ personId, onClose }: UnlockDialogProps): ReactElement {
  const { t } = useTranslation()
  const stored = useStoredKey()

  if (!isCryptoAvailable()) {
    return <Alert color="red">{t('vault.httpsRequired')}</Alert>
  }

  if (stored.isError) {
    return <Alert color="red">{t('vault.loadFailed')}</Alert>
  }

  if (stored.data === undefined) {
    return <Skeleton height="6rem" />
  }

  return stored.data === null ? (
    <SetPasswordForm personId={personId} onDone={onClose} />
  ) : (
    <UnlockForm stored={stored.data} personId={personId} onDone={onClose} />
  )
}

export function UnlockDialog(props: UnlockDialogProps): ReactElement {
  const { t } = useTranslation()

  return (
    <AppDialog title={t('vault.title')} onClose={props.onClose}>
      <UnlockBody {...props} />
    </AppDialog>
  )
}
