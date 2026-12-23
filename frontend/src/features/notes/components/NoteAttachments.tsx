import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { Attachments } from '../../../shared/ui'
import { useNoteAttachmentOperations } from '../api/noteAttachments.queries'

interface NoteAttachmentsProps {
  readonly note: NoteResponse
  readonly className?: string | undefined
  readonly readOnly?: boolean | undefined
}

export function NoteAttachments({ note, className, readOnly }: NoteAttachmentsProps): ReactElement {
  const { t } = useTranslation()
  const operations = useNoteAttachmentOperations(note.id)

  return (
    <Attachments
      operations={operations}
      readOnly={readOnly}
      canAdd={!note.archived}
      addDisabledReason={t('notes.detail.archivedHint')}
      className={className}
    />
  )
}
