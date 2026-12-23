import { Alert, Button, Group, Stack, Switch, Text } from '@mantine/core'
import type { TFunction } from 'i18next'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { NOTE_LIST_REQUEST_NAME_MAX_LENGTH } from '../../../shared/api/generated/limits'
import type { NoteListResponse } from '../../../shared/api/generated/types'
import { AppDialog, DiscardChangesDialog, InlineNameForm } from '../../../shared/ui'
import { useVaultSession } from '../../vault'
import { useNoteListEditorModel } from './useNoteListEditor'
import type { NoteListEditorModel } from './useNoteListEditor'

function fieldErrorText(t: TFunction, error: ReactNode): string | undefined {
  if (typeof error !== 'string') {
    return undefined
  }

  return t(`notes.error.${error}`, {
    defaultValue: t('notes.error.note_list_name_invalid'),
    max: NOTE_LIST_REQUEST_NAME_MAX_LENGTH,
  })
}

function SaveErrorAlert({
  message,
  onRetry,
}: {
  readonly message: string
  readonly onRetry: () => void
}): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red">
      <Group justify="space-between" gap="sm">
        <Text size="sm">{message}</Text>
        <Button variant="default" onClick={onRetry}>
          {t('notes.lists.retry')}
        </Button>
      </Group>
    </Alert>
  )
}

interface NoteListEditorProps {
  readonly list: NoteListResponse | null
  readonly onClose: () => void
  readonly onMissing: () => void
}

/** Offered only in an unlocked session, so a locked app never mentions encryption. */
function EncryptedChoice({ model }: { readonly model: NoteListEditorModel }): ReactElement | null {
  const { t } = useTranslation()

  if (useVaultSession() === null) {
    return null
  }

  return (
    <Switch
      label={t('notes.lists.encrypted')}
      description={t('notes.lists.encryptedHint')}
      checked={model.form.values.encrypted}
      onChange={(event) => {
        model.form.setFieldValue('encrypted', event.currentTarget.checked)
      }}
    />
  )
}

export function NoteListEditor({ list, onClose, onMissing }: NoteListEditorProps): ReactElement {
  const { t } = useTranslation()
  const model = useNoteListEditorModel({ list, onClose, onMissing })

  return (
    <>
      <AppDialog
        title={model.isEditing ? t('notes.lists.editTitle') : t('notes.nav.newList')}
        onClose={model.requestClose}
        compact
      >
        <Stack gap="sm">
          {model.saveError === null ? null : (
            <SaveErrorAlert message={model.saveError} onRetry={model.retry} />
          )}
          {model.isEditing ? null : <EncryptedChoice model={model} />}
          <InlineNameForm
            label={t('notes.lists.nameLabel', { max: NOTE_LIST_REQUEST_NAME_MAX_LENGTH })}
            placeholder={t('notes.lists.namePlaceholder')}
            value={model.form.values.name}
            maxLength={NOTE_LIST_REQUEST_NAME_MAX_LENGTH}
            error={fieldErrorText(t, model.form.errors.name)}
            action={{
              label: model.isEditing ? t('notes.lists.save') : t('notes.lists.create'),
              loading: model.submitting,
              disabled: !model.canSubmit,
            }}
            onChange={(value) => {
              model.form.setFieldValue('name', value)
            }}
            onSubmit={model.submit}
          />
        </Stack>
      </AppDialog>
      {model.discardOpened ? (
        <DiscardChangesDialog onCancel={model.dismissDiscard} onDiscard={onClose} />
      ) : null}
    </>
  )
}
