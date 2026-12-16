import { IconTag } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TagResponse } from '../../../../shared/api/generated/types'
import { AppDialog, DiscardChangesDialog } from '../../../../shared/ui'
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
      <AppDialog
        title={model.isEditing ? t('tags.editTitle') : t('tags.newTitle')}
        onClose={model.requestClose}
        icon={IconTag}
      >
        <TagEditorForm model={model} />
      </AppDialog>
      {model.discardOpened ? (
        <DiscardChangesDialog onCancel={model.dismissDiscard} onDiscard={onClose} />
      ) : null}
    </>
  )
}
