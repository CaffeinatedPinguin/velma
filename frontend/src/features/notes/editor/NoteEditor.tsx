import { Alert, Button, Stack, Text } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement, SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import {
  DiscardChangesDialog,
  inspectorStyles,
  MOBILE_QUERY,
  useDirtyReport,
  useOpenFocus,
} from '../../../shared/ui'
import { NoteAttachments } from '../components/NoteAttachments'
import { CrossingConfirm } from '../lists/CrossingConfirm'
import { NoteDeleteDialog } from '../components/NoteDeleteDialog'
import type { NoteActions } from '../components/noteActions'
import { draftFromNote, EMPTY_NOTE_DRAFT, isEncrypted } from '../model'
import { NoteEditorFields } from './NoteEditorFields'
import { DesktopHeader, PhoneHeader } from './NoteEditorHeader'
import { NoteEditorProperties } from './NoteEditorProperties'
import { useNoteEditorModel } from './useNoteEditor'
import type { NoteEditorModel } from './useNoteEditor'

interface NoteEditorProps {
  /** Null while a new note is being written. */
  readonly note: NoteResponse | null
  readonly listId: string | null
  /** The row actions of the open note; a new note has none. */
  readonly actions?: NoteActions | undefined
  readonly onClose: () => void
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
}

interface FooterProps {
  readonly model: NoteEditorModel
  readonly note: NoteResponse | null
}

function saveLabelOf(pending: boolean, create: boolean): string {
  if (pending) {
    return 'notes.editor.saving'
  }

  return create ? 'notes.editor.create' : 'notes.editor.save'
}

function FooterActions({ model, note }: FooterProps): ReactElement {
  const { t } = useTranslation()
  const archived = note?.archived === true

  return (
    <div className={inspectorStyles.footerActions}>
      <Button variant="default" onClick={model.requestClose}>
        {t('common.cancel')}
      </Button>
      {archived ? null : (
        <Button type="submit" loading={model.pending} disabled={!model.canSubmit}>
          {t(saveLabelOf(model.pending, note === null))}
        </Button>
      )}
    </div>
  )
}

function EditorFooter({ model, note }: FooterProps): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={inspectorStyles.footer}>
      {note === null ? null : (
        /* The phone footer has no room for it; the "⋯" menu deletes there. */
        <Button variant="subtle" color="red" visibleFrom="sm" onClick={model.requestDelete}>
          {t('notes.editor.deleteButton')}
        </Button>
      )}
      <FooterActions model={model} note={note} />
    </div>
  )
}

interface EditorDialogsProps {
  readonly model: NoteEditorModel
  readonly note: NoteResponse | null
  readonly onClose: () => void
}

function EditorDialogs({ model, note, onClose }: EditorDialogsProps): ReactElement {
  return (
    <>
      {model.crossing === null ? null : (
        <CrossingConfirm
          target={model.crossing}
          pending={model.pending}
          onCancel={model.cancelCrossing}
          onConfirm={model.confirmCrossing}
        />
      )}
      {model.discardOpened ? (
        <DiscardChangesDialog onCancel={model.cancelDiscard} onDiscard={model.discard} />
      ) : null}
      {model.deleteOpened && note !== null ? (
        <NoteDeleteDialog
          noteId={note.id}
          onClose={model.cancelDelete}
          onDeleted={() => {
            model.deleted()
            onClose()
          }}
        />
      ) : null}
    </>
  )
}

function SaveError({
  message,
  onRetry,
}: {
  readonly message: string
  readonly onRetry: () => void
}): ReactElement {
  const { t } = useTranslation()

  return (
    <div className={inspectorStyles.errors}>
      <Alert color="red" title={message}>
        <Button variant="default" onClick={onRetry}>
          {t('notes.editor.retry')}
        </Button>
      </Alert>
    </div>
  )
}

function EditorForm({ model, note }: FooterProps): ReactElement {
  const { t } = useTranslation()
  const archived = note?.archived === true
  const submit = (event: SyntheticEvent): void => {
    event.preventDefault()
    model.submit()
  }

  return (
    <form className={inspectorStyles.body} onSubmit={submit} noValidate>
      <div className={inspectorStyles.scroll}>
        {archived ? (
          <Text size="xs" c="dimmed">
            {t('notes.detail.archivedHint')}
          </Text>
        ) : null}
        <NoteEditorFields model={model} archived={archived} />
        {note === null || isEncrypted(note) ? null : (
          <Stack gap="0" className={inspectorStyles.attachments}>
            <NoteAttachments key={note.id} note={note} />
          </Stack>
        )}
      </div>
      <NoteEditorProperties model={model} note={note} />
      {model.saveError === null ? null : (
        <SaveError message={model.saveError} onRetry={model.submit} />
      )}
      <EditorFooter model={model} note={note} />
    </form>
  )
}

/**
 * The note inspector, built like the task editor: title and content without
 * boxes, the list and the tags in the bar above the footer. A new and an
 * existing note share it.
 */
export function NoteEditor({
  note,
  listId,
  actions,
  onClose,
  onDirtyChange,
}: NoteEditorProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const initial = note === null ? EMPTY_NOTE_DRAFT : draftFromNote(note)
  const model = useNoteEditorModel({ note, initial, listId, onClose, onSaved: onClose })

  useDirtyReport(model.dirty, onDirtyChange)
  const title = t(note === null ? 'notes.editor.createTitle' : 'notes.editor.editTitle')
  const section = useOpenFocus()
  const Header = isPhone ? PhoneHeader : DesktopHeader

  return (
    <section ref={section} tabIndex={-1} className={inspectorStyles.editor} aria-label={title}>
      <Header title={title} note={note} actions={actions} onClose={model.requestClose} />
      <EditorForm model={model} note={note} />
      <EditorDialogs model={model} note={note} onClose={onClose} />
    </section>
  )
}
