import { Alert, Button, Group, Text, TextInput } from '@mantine/core'
import type { UseFormReturnType } from '@mantine/form'
import type { TFunction } from 'i18next'
import type { ReactElement, ReactNode, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { TAG_REQUEST_NAME_MAX_LENGTH } from '../../../shared/api/generated/limits'
import type { TagResponse } from '../../../shared/api/generated/types'
import type { TagFormValues } from '../model'
import styles from '../tags.module.css'
import { useTagEditorModel } from '../useTagEditor'
import { TagColorPalette } from './TagColorPalette'
import { TagDialog } from './TagDialog'

function fieldErrorText(t: TFunction, error: ReactNode): string | undefined {
  if (typeof error !== 'string') {
    return undefined
  }
  return t(`tags.error.${error}`, {
    defaultValue: t('tags.error.tag_name_invalid'),
    max: TAG_REQUEST_NAME_MAX_LENGTH,
  })
}

interface TagEditorFormProps {
  readonly form: UseFormReturnType<TagFormValues>
  readonly tag: TagResponse | null
  readonly saveError: string | null
  readonly submitting: boolean
  readonly onSubmit: (event?: SyntheticEvent<HTMLFormElement>) => void
  readonly onRetry: () => void
  readonly onCancel: () => void
  readonly onDelete: () => void
}

interface TagEditorFooterProps {
  readonly isEditing: boolean
  readonly submitting: boolean
  readonly canSubmit: boolean
  readonly onCancel: () => void
  readonly onDelete: () => void
}

function TagEditorFooter({
  isEditing,
  submitting,
  canSubmit,
  onCancel,
  onDelete,
}: TagEditorFooterProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.footer}>
      {isEditing ? (
        <Button variant="default" color="red" className={styles.footerDelete} onClick={onDelete}>
          {t('tags.deleteTag')}
        </Button>
      ) : null}
      <Button variant="default" onClick={onCancel}>
        {t('tags.cancel')}
      </Button>
      <Button type="submit" loading={submitting} disabled={!canSubmit}>
        {isEditing ? t('tags.save') : t('tags.create')}
      </Button>
    </div>
  )
}

function TagEditorForm({ form, tag, ...props }: TagEditorFormProps): ReactElement {
  const { t } = useTranslation()
  // Mantine's own form state decides: a clean draft saves nothing, and neither
  // does an invalid one or one carrying a server error under the field.
  const canSubmit = form.isDirty() && form.isValid() && form.errors.name === undefined
  return (
    <form className={styles.form} onSubmit={props.onSubmit}>
      {props.saveError === null ? null : (
        <Alert color="red">
          <Group justify="space-between" gap="sm">
            <Text size="sm">{props.saveError}</Text>
            <Button variant="default" onClick={props.onRetry}>
              {t('tags.retry')}
            </Button>
          </Group>
        </Alert>
      )}
      <TextInput
        {...form.getInputProps('name')}
        label={t('tags.nameLabel', { max: TAG_REQUEST_NAME_MAX_LENGTH })}
        error={fieldErrorText(t, form.errors.name)}
        autoComplete="off"
      />
      <TagColorPalette
        value={form.values.color}
        onChange={(color) => {
          form.setFieldValue('color', color)
        }}
      />
      <TagEditorFooter
        isEditing={tag !== null}
        submitting={props.submitting}
        canSubmit={canSubmit}
        onCancel={props.onCancel}
        onDelete={props.onDelete}
      />
    </form>
  )
}

interface TagDiscardDialogProps {
  readonly onCancel: () => void
  readonly onDiscard: () => void
}

function TagDiscardDialog({ onCancel, onDiscard }: TagDiscardDialogProps): ReactElement {
  const { t } = useTranslation()
  return (
    <TagDialog title={t('tags.discardTitle')} onClose={onCancel}>
      <Group justify="space-between" gap="sm">
        <Text size="sm">{t('tags.discardText')}</Text>
        <Group gap="sm">
          <Button variant="default" onClick={onCancel}>
            {t('tags.cancel')}
          </Button>
          <Button color="red" onClick={onDiscard}>
            {t('tags.discard')}
          </Button>
        </Group>
      </Group>
    </TagDialog>
  )
}

interface TagEditorProps {
  readonly tag: TagResponse | null
  readonly tags: readonly TagResponse[]
  readonly onClose: () => void
  readonly onMissing: () => void
  readonly onDeleteRequest: (tag: TagResponse) => void
}

export function TagEditor({
  tag,
  tags,
  onClose,
  onMissing,
  onDeleteRequest,
}: TagEditorProps): ReactElement {
  const { t } = useTranslation()
  const model = useTagEditorModel(tag, tags, onClose, onMissing)

  return (
    <>
      <TagDialog
        title={tag === null ? t('tags.newTitle') : t('tags.editTitle')}
        onClose={model.requestClose}
      >
        <TagEditorForm
          form={model.form}
          tag={tag}
          saveError={model.saveError}
          submitting={model.submitting}
          onSubmit={model.submit}
          onRetry={model.retry}
          onCancel={model.requestClose}
          onDelete={() => {
            if (tag !== null) {
              onDeleteRequest(tag)
            }
          }}
        />
      </TagDialog>
      {model.discardOpened ? (
        <TagDiscardDialog onCancel={model.dismissDiscard} onDiscard={onClose} />
      ) : null}
    </>
  )
}
