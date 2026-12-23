import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteAppendResponse, NoteResponse } from '../../../shared/api/generated/types'
import { AppDialog } from '../../../shared/ui'
import { NoteAppendForm } from './NoteAppendForm'

interface NoteAppendDialogProps {
  readonly note: NoteResponse
  readonly onClose: () => void
  readonly onAppended: (result: NoteAppendResponse, fragment: string) => void
}

/** The append composer for one note, opened from its detail or row menu. */
export function NoteAppendDialog({
  note,
  onClose,
  onAppended,
}: NoteAppendDialogProps): ReactElement {
  const { t } = useTranslation()

  return (
    <AppDialog title={t('notes.append.title')} onClose={onClose}>
      <NoteAppendForm note={note} onCancel={onClose} onAppended={onAppended} />
    </AppDialog>
  )
}
