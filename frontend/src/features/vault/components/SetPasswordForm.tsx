import { Alert, Button, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import type { ReactElement, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { privateSessionConfig } from '../../../shared/config'
import { DialogFooter } from '../../../shared/ui'
import { setPasswordAndUnlock } from '../actions'
import { DurationChoice } from './DurationChoice'
import { NewPasswordFields } from './NewPasswordFields'
import { useNewPassword } from './useNewPassword'
import { useSubmit } from './useSubmit'

interface SetPasswordFormProps {
  readonly personId: string
  readonly onDone: () => void
}

/** The first use: the person chooses the password and unlocks at once. */
export function SetPasswordForm({ personId, onDone }: SetPasswordFormProps): ReactElement {
  const { t } = useTranslation()
  const password = useNewPassword()
  const [minutes, setMinutes] = useState<number>(privateSessionConfig.defaultMinutes)
  const submit = useSubmit(onDone)
  const send = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault()
    submit.run(() => setPasswordAndUnlock({ password: password.value, personId, minutes }))
  }

  return (
    <form onSubmit={send}>
      <Stack gap="md">
        <Text size="sm">{t('vault.setIntro')}</Text>
        {submit.failed ? <Alert color="red">{t('vault.setFailed')}</Alert> : null}
        <NewPasswordFields model={password} />
        <DurationChoice minutes={minutes} onChange={setMinutes} />
        <Alert color="red">{t('vault.noRecovery')}</Alert>
        <DialogFooter>
          <Button variant="default" onClick={onDone}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={submit.pending} disabled={!password.valid}>
            {t('vault.setAndUnlock')}
          </Button>
        </DialogFooter>
      </Stack>
    </form>
  )
}
