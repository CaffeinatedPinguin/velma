import { isEncrypted } from '../model'
import { Button } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { inspectorStyles, MOBILE_QUERY, PreviewFooter, useOpenFocus } from '../../../shared/ui'
import { NoteAttachments } from '../components/NoteAttachments'
import { NoteDeleteDialog } from '../components/NoteDeleteDialog'
import type { NoteActions } from '../components/noteActions'
import type { AppendHighlight } from '../components/useNoteModes'
import { DesktopHeader, PhoneHeader } from './NoteEditorHeader'
import { NotePreviewContent } from './NotePreviewContent'

interface NotePreviewProps {
  readonly note: NoteResponse
  readonly actions: NoteActions
  readonly highlight: AppendHighlight | null
  readonly onEdit: () => void
  readonly onClose: () => void
}

/** Appending is a server action of its own, so the preview offers it directly. */
function appendButton(note: NoteResponse, actions: NoteActions, label: string) {
  if (note.archived || isEncrypted(note)) {
    return null
  }

  return (
    <Button
      variant="subtle"
      onClick={() => {
        actions.onAppend(note)
      }}
    >
      {label}
    </Button>
  )
}

type PreviewBodyProps = NotePreviewProps & { readonly onDelete: () => void }

function PreviewBody(props: PreviewBodyProps): ReactElement {
  const { note, actions, highlight, onEdit, onClose, onDelete } = props
  const { t } = useTranslation()

  return (
    <div className={inspectorStyles.body}>
      <div className={inspectorStyles.scroll}>
        <NotePreviewContent note={note} highlight={highlight} />
        {isEncrypted(note) ? null : (
          <div className={inspectorStyles.attachments}>
            <NoteAttachments key={note.id} note={note} readOnly />
          </div>
        )}
      </div>
      <PreviewFooter
        deleteLabel={t('notes.editor.deleteButton')}
        onDelete={onDelete}
        extra={appendButton(note, actions, t('notes.actions.append'))}
        onClose={onClose}
        onEdit={note.archived ? undefined : onEdit}
      />
    </div>
  )
}

/** An opened note is read first; "Edytuj" turns it into the form. */
export function NotePreview(props: NotePreviewProps): ReactElement {
  const { note, actions, onClose } = props
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const section = useOpenFocus()
  const [deleting, setDeleting] = useState(false)
  const title = t('notes.editor.editTitle')
  const Header = isPhone ? PhoneHeader : DesktopHeader

  return (
    <section ref={section} tabIndex={-1} className={inspectorStyles.editor} aria-label={title}>
      <Header title={title} note={note} actions={actions} preview onClose={onClose} />
      <PreviewBody
        {...props}
        onDelete={() => {
          setDeleting(true)
        }}
      />
      {deleting ? (
        <NoteDeleteDialog
          noteId={note.id}
          onClose={() => {
            setDeleting(false)
          }}
          onDeleted={onClose}
        />
      ) : null}
    </section>
  )
}
