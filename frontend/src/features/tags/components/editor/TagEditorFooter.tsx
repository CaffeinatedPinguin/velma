import { Button } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { DialogFooter } from '../../../../shared/ui'
import styles from '../../tags.module.css'
import type { TagEditorModel } from './useTagEditor'

interface TagEditorFooterProps {
  readonly model: TagEditorModel
}

export function TagEditorFooter({ model }: TagEditorFooterProps): ReactElement {
  const { t } = useTranslation()

  return (
    <DialogFooter className={styles.footer}>
      {model.canDelete ? (
        <Button
          variant="outline"
          color="red"
          className={styles.footerDelete}
          onClick={model.requestDelete}
        >
          {t('tags.deleteTag')}
        </Button>
      ) : null}
      <Button variant="default" onClick={model.requestClose}>
        {t('tags.cancel')}
      </Button>
      <Button type="submit" loading={model.submitting} disabled={!model.canSubmit}>
        {model.isEditing ? t('tags.save') : t('tags.create')}
      </Button>
    </DialogFooter>
  )
}
