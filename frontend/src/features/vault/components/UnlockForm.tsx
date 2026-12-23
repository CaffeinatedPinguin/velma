import { Alert, Button, PasswordInput, Stack } from '@mantine/core'
import { useState } from 'react'
import type { ReactElement, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { privateSessionConfig } from '../../../shared/config'
import { DialogFooter } from '../../../shared/ui'
import { unlock } from '../actions'
import type { StoredKey } from '../crypto'
import { DurationChoice } from './DurationChoice'
import { useSubmit } from './useSubmit'

interface UnlockFormProps {
  readonly stored: StoredKey
  readonly personId: string
  readonly onDone: () => void
}

export function UnlockForm({ stored, personId, onDone }: UnlockFormProps): ReactElement {
  const { t } = useTranslation()
  const [password, setPassword] = useState('')
  const [minutes, setMinutes] = useState<number>(privateSessionConfig.defaultMinutes)
  const submit = useSubmit(onDone)
  const send = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault()
    submit.run(() => unlock(stored, { password, personId, minutes }))
  }

  return (
    <form onSubmit={send}>
      <Stack gap="md">
        {submit.failed ? <Alert color="red">{t('vault.unlockFailed')}</Alert> : null}
        <PasswordInput
          label={t('vault.password')}
          value={password}
          autoComplete="off"
          data-autofocus
          onChange={(event) => {
            setPassword(event.currentTarget.value)
          }}
        />
        <DurationChoice minutes={minutes} onChange={setMinutes} />
        <DialogFooter>
          <Button variant="default" onClick={onDone}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={submit.pending} disabled={password === ''}>
            {t('vault.unlock')}
          </Button>
        </DialogFooter>
      </Stack>
    </form>
  )
}
