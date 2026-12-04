import type { ReactElement } from 'react'
import styles from '../../tags.module.css'
import { TagColorPalette } from './TagColorPalette'
import { TagEditorFooter } from './TagEditorFooter'
import { TagNameField } from './TagNameField'
import { TagSaveError } from './TagSaveError'
import type { TagEditorModel } from './useTagEditor'

interface TagEditorFormProps {
  readonly model: TagEditorModel
}

export function TagEditorForm({ model }: TagEditorFormProps): ReactElement {
  return (
    <form className={styles.form} onSubmit={model.submit}>
      {model.saveError === null ? null : (
        <TagSaveError message={model.saveError} onRetry={model.retry} />
      )}
      <TagNameField form={model.form} />
      <TagColorPalette
        value={model.form.values.color}
        onChange={(color) => {
          model.form.setFieldValue('color', color)
        }}
      />
      <TagEditorFooter model={model} />
    </form>
  )
}
