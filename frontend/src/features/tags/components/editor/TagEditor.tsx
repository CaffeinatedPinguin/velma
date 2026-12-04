import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TagResponse } from '../../../../shared/api/generated/types'
import { TagDialog } from '../TagDialog'
import { TagDiscardDialog } from './TagDiscardDialog'
import { TagEditorForm } from './TagEditorForm'
import { useTagEditorModel } from './useTagEditor'

interface TagEditorProps {
  readonly tag: TagResponse | null
  readonly tags: readonly TagResponse[]
  readonly onClose: () => void
  readonly onMissing: () => void
  readonly onDeleteRequest: (tag: TagResponse) => void
}

// The single owner of the draft above the desktop/phone switch (ADR 0008): the
// dialog and the discard confirmation only present that one model.
export function TagEditor({
  tag,
  tags,
  onClose,
  onMissing,
  onDeleteRequest,
}: TagEditorProps): ReactElement {
  const { t } = useTranslation()
  const model = useTagEditorModel({ tag, tags, onClose, onMissing, onDeleteRequest })

  return (
    <>
      <TagDialog
        title={model.isEditing ? t('tags.editTitle') : t('tags.newTitle')}
        onClose={model.requestClose}
      >
        <TagEditorForm model={model} />
      </TagDialog>
      {model.discardOpened ? (
        <TagDiscardDialog onCancel={model.dismissDiscard} onDiscard={onClose} />
      ) : null}
    </>
  )
}
