import { Alert, Button, PasswordInput, Stack, Text, TextInput } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useQueryClient } from '@tanstack/react-query'
import type { ReactElement, SyntheticEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AppDialog,
  DialogFooter,
  SectionBlock,
  SectionCard,
  SectionFooter,
} from '../../../shared/ui'
import { lock } from '../actions'
import { deleteVault, getVault, replaceVault, VaultEventKind } from '../api/vault.api'
import { useStoredKey, vaultQueryKey } from '../api/vault.queries'
import { changePassword } from '../crypto'
import { NewPasswordFields } from './NewPasswordFields'
import { useNewPassword } from './useNewPassword'
import { useSubmit } from './useSubmit'

interface ChangeFormProps {
  readonly personId: string
}

function useChangeForm({ personId }: ChangeFormProps) {
  const queryClient = useQueryClient()
  const [current, setCurrent] = useState('')
  const next = useNewPassword()
  const [saved, setSaved] = useState(false)
  const submit = useSubmit(() => {
    setCurrent('')
    next.reset()
    setSaved(true)
    void queryClient.invalidateQueries({ queryKey: vaultQueryKey })
  })
  const send = (event: SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault()
    setSaved(false)
    submit.run(async () => {
      const passwords = { current, next: next.value }

      // Read anew: rewrapping a replaced key would overwrite the current one.
      const stored = await getVault()

      if (stored === null) {
        throw new Error('No password is set')
      }

      await replaceVault(await changePassword(stored, passwords, personId))
    })
  }

  return { current, setCurrent, next, saved, submit, send }
}

function ChangeForm(props: ChangeFormProps): ReactElement {
  const { t } = useTranslation()
  const { current, setCurrent, next, saved, submit, send } = useChangeForm(props)

  return (
    <form onSubmit={send}>
      <SectionBlock>
        <Stack gap="sm">
          {submit.failed ? <Alert color="red">{t('vault.changeFailed')}</Alert> : null}
          {saved ? <Alert color="green">{t('vault.changed')}</Alert> : null}
          <PasswordInput
            label={t('vault.currentPassword')}
            value={current}
            autoComplete="off"
            onChange={(event) => {
              setCurrent(event.currentTarget.value)
            }}
          />
          <NewPasswordFields model={next} />
        </Stack>
      </SectionBlock>
      <SectionFooter>
        <Button type="submit" loading={submit.pending} disabled={current === '' || !next.valid}>
          {t('vault.changePassword')}
        </Button>
      </SectionFooter>
    </form>
  )
}

/** Works without the password, so it asks for a typed word instead. */
function DeleteDialog({ onClose }: { readonly onClose: () => void }): ReactElement {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [word, setWord] = useState('')
  const submit = useSubmit(() => {
    lock(VaultEventKind.LOCKED_BY_USER)
    void queryClient.invalidateQueries()
    onClose()
  })

  return (
    <AppDialog title={t('vault.deleteTitle')} onClose={onClose}>
      <Stack gap="md">
        <Alert color="red">{t('vault.deleteText')}</Alert>
        {submit.failed ? <Alert color="red">{t('vault.deleteFailed')}</Alert> : null}
        <TextInput
          label={t('vault.deleteConfirmLabel', { word: t('vault.deleteWord') })}
          value={word}
          onChange={(event) => {
            setWord(event.currentTarget.value)
          }}
        />
        <DialogFooter>
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            color="red"
            loading={submit.pending}
            disabled={word !== t('vault.deleteWord')}
            onClick={() => {
              submit.run(deleteVault)
            }}
          >
            {t('vault.delete')}
          </Button>
        </DialogFooter>
      </Stack>
    </AppDialog>
  )
}

/** The rare actions; unlocking itself is the lock icon of the app. */
export function VaultSettings({ personId }: { readonly personId: string }): ReactElement | null {
  const { t } = useTranslation()
  const stored = useStoredKey()
  const [deleting, { open, close }] = useDisclosure(false)

  if (stored.data === undefined) {
    return null
  }

  return (
    <SectionCard heading={t('vault.title')}>
      {stored.data === null ? (
        <SectionBlock>
          <Text size="sm">{t('vault.notSet')}</Text>
        </SectionBlock>
      ) : (
        <>
          <ChangeForm personId={personId} />
          <SectionFooter>
            <Button variant="subtle" color="red" onClick={open}>
              {t('vault.deleteButton')}
            </Button>
          </SectionFooter>
        </>
      )}
      {deleting ? <DeleteDialog onClose={close} /> : null}
    </SectionCard>
  )
}
