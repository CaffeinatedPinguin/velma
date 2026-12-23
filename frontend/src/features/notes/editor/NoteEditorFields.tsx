import { Text, TextInput, Textarea } from '@mantine/core'
import type { TFunction } from 'i18next'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import {
  NOTE_REQUEST_CONTENT_MAX_LENGTH,
  NOTE_REQUEST_TITLE_MAX_LENGTH,
} from '../../../shared/api/generated/limits'
import { inspectorStyles } from '../../../shared/ui'
import type { NoteEditorModel } from './useNoteEditor'

interface NoteEditorFieldsProps {
  readonly model: NoteEditorModel
  readonly archived: boolean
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

  return null
}

/** A new, untouched note is not an error yet. */
function visibleContentError(model: NoteEditorModel): string | null {
  const key = model.errors.content

  return key === 'content_required' && !model.contentTouched ? null : key
}

type TitleFieldProps = Pick<NoteEditorFieldsProps, 'model' | 'archived'>

function TitleField({ model, archived }: TitleFieldProps): ReactElement {
  const { t } = useTranslation()

  return (
    <TextInput
      className={inspectorStyles.titleInput}
      aria-label={t('notes.editor.titleLabel')}
      placeholder={t('notes.editor.titlePlaceholder')}
      value={model.values.title}
      autoFocus={model.create}
      autoComplete="off"
      readOnly={archived || model.pending}
      error={errorMessage(model.errors.title, t)}
      onChange={(event) => {
        model.setTitle(event.currentTarget.value)
      }}
    />
  )
}

function ContentField({ model, archived }: NoteEditorFieldsProps): ReactElement {
  const { t } = useTranslation()
  const error = errorMessage(visibleContentError(model), t)

  return (
    <>
      <Textarea
        className={inspectorStyles.descriptionInput}
        aria-label={t('notes.editor.contentLabel')}
        placeholder={t('notes.editor.contentPlaceholder')}
        value={model.values.content}
        readOnly={archived || model.pending}
        aria-invalid={error !== null}
        onBlur={model.touchContent}
        onChange={(event) => {
          model.setContent(event.currentTarget.value)
        }}
      />
      {error === null ? null : (
        <Text size="sm" c="red">
          {error}
        </Text>
      )}
    </>
  )
}

export function NoteEditorFields(props: NoteEditorFieldsProps): ReactElement {
  return (
    <>
      <TitleField model={props.model} archived={props.archived} />
      <ContentField {...props} />
    </>
  )
}
