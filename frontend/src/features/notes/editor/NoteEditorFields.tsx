import { Stack, Text, TextInput, Textarea } from '@mantine/core'
import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import {
  NOTE_REQUEST_CONTENT_MAX_LENGTH,
  NOTE_REQUEST_TAG_IDS_MAX_ITEMS,
  NOTE_REQUEST_TITLE_MAX_LENGTH,
} from '../../../shared/api/generated/limits'
import { TagPicker } from '../../tags'
import { NoteListField } from '../lists/NoteListField'
import { codePointLength } from '../model'
import styles from '../notes.module.css'
import type { NoteEditorModel } from './useNoteEditor'

interface NoteEditorFieldsProps {
  readonly model: NoteEditorModel
}

function errorMessage(key: string | null, t: TFunction): string | null {
  if (key === 'content_required') {
    return t('notes.editor.errors.contentRequired')
  }
  if (key === 'content_too_long') {
    return t('notes.editor.errors.contentTooLong', { max: NOTE_REQUEST_CONTENT_MAX_LENGTH })
  }
  if (key === 'title_too_long') {
    return t('notes.editor.errors.titleTooLong', { max: NOTE_REQUEST_TITLE_MAX_LENGTH })
  }
  if (key === 'tags_too_many') {
    return t('notes.editor.errors.tagsTooMany', { max: NOTE_REQUEST_TAG_IDS_MAX_ITEMS })
  }
  return null
}

function TitleField({ model }: NoteEditorFieldsProps): ReactElement {
  const { t } = useTranslation()
  const count = codePointLength(model.values.title)
  const error = errorMessage(model.errors.title, t)
  return (
    <div>
      <TextInput
        label={t('notes.editor.titleLabel')}
        placeholder={t('notes.editor.titlePlaceholder')}
        value={model.values.title}
        autoFocus={model.create}
        readOnly={model.pending}
        onChange={(event) => {
          model.setTitle(event.currentTarget.value)
        }}
      />
      <p className={styles.counter} data-error={model.errors.title !== null}>
        {t('notes.editor.titleCounter', { count, max: NOTE_REQUEST_TITLE_MAX_LENGTH })}
      </p>
      {error === null ? null : <Text className={styles.errorText}>{error}</Text>}
    </div>
  )
}

function ContentField({ model }: NoteEditorFieldsProps): ReactElement {
  const { t } = useTranslation()
  const count = codePointLength(model.values.content)
  const error = errorMessage(model.errors.content, t)
  return (
    <div>
      <Textarea
        classNames={{ input: styles.textarea }}
        label={t('notes.editor.contentLabel')}
        placeholder={t('notes.editor.contentPlaceholder')}
        value={model.values.content}
        readOnly={model.pending}
        data-invalid={model.errors.content === 'content_required' ? true : undefined}
        onChange={(event) => {
          model.setContent(event.currentTarget.value)
        }}
      />
      <p className={styles.counter} data-error={model.errors.content === 'content_too_long'}>
        {t('notes.editor.contentCounter', { count, max: NOTE_REQUEST_CONTENT_MAX_LENGTH })}
      </p>
      {error === null ? null : <Text className={styles.errorText}>{error}</Text>}
    </div>
  )
}

function TagsField({ model }: NoteEditorFieldsProps): ReactElement {
  const { t } = useTranslation()
  const error = errorMessage(model.errors.tags, t)
  return (
    <div>
      <TagPicker
        label={t('notes.editor.tagsLabel')}
        value={[...model.values.tagIds]}
        onChange={model.setTagIds}
        {...(model.pending ? { disabled: true } : {})}
      />
      {error === null ? null : <Text className={styles.errorText}>{error}</Text>}
    </div>
  )
}

export function NoteEditorFields({ model }: NoteEditorFieldsProps): ReactElement {
  return (
    <Stack gap="sm" className={styles.editorBody}>
      <TitleField model={model} />
      {model.create ? <NoteListField model={model} /> : null}
      <TagsField model={model} />
      <ContentField model={model} />
    </Stack>
  )
}
