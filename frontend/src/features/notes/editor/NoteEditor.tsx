import { Alert, Button } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { DiscardChangesDialog, MOBILE_QUERY, useHidePhoneFooter } from '../../../shared/ui'
import { NoteAttachments } from '../components/NoteAttachments'
import { NoteDeleteDialog } from '../components/NoteDeleteDialog'
import { draftFromNote, EMPTY_NOTE_DRAFT } from '../model'
import styles from '../notes.module.css'
import { NoteEditorFields } from './NoteEditorFields'
import { useNoteEditorModel } from './useNoteEditor'
import type { NoteEditorModel } from './useNoteEditor'

interface NoteEditorProps {
  readonly note: NoteResponse | null
  readonly create: boolean
  readonly listId: string | null
  readonly onClose: () => void
  readonly onSaved: (note: NoteResponse) => void
  readonly onDeleted?: (() => void) | undefined
  readonly onDirtyChange?: ((dirty: boolean) => void) | undefined
}

function useDirtyReport(
  dirty: boolean,
  onDirtyChange: ((dirty: boolean) => void) | undefined,
): void {
  const report = useRef(onDirtyChange)
  useEffect(() => {
    report.current = onDirtyChange
  }, [onDirtyChange])
  useEffect(() => {
    report.current?.(dirty)
  }, [dirty])
  useEffect(
    () => () => {
      report.current?.(false)
    },
    [],
  )
}

interface SaveErrorProps {
  readonly onRetry: () => void
}

function SaveError({ onRetry }: SaveErrorProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Alert color="red" title={t('notes.editor.saveError')}>
      <Button variant="default" onClick={onRetry}>
        {t('notes.editor.retry')}
      </Button>
    </Alert>
  )
}

interface EditorHeaderProps {
  readonly model: ReturnType<typeof useNoteEditorModel>
  readonly phone: boolean
}

function headerKey(create: boolean, phone: boolean): string {
  if (create) {
    return phone ? 'notes.editor.phoneCreateTitle' : 'notes.editor.createTitle'
  }
  return phone ? 'notes.editor.phoneEditTitle' : 'notes.editor.editTitle'
}

function EditorHeader({ model, phone }: EditorHeaderProps): ReactElement {
  const { t } = useTranslation()
  const key = headerKey(model.create, phone)
  return (
    <div className={styles.paneHeader}>
      <span className={styles.paneHeaderTitle}>{t(key)}</span>
      <Button variant="subtle" size="compact-sm" onClick={model.requestClose}>
        {t('notes.editor.close')}
      </Button>
    </div>
  )
}

interface EditorFooterProps {
  readonly model: ReturnType<typeof useNoteEditorModel>
}

function saveLabelOf(model: NoteEditorModel, t: (key: string) => string): string {
  if (model.pending) {
    return t('notes.editor.saving')
  }
  return model.create ? t('notes.editor.create') : t('notes.editor.save')
}

function EditorFooter({ model }: EditorFooterProps): ReactElement {
  const { t } = useTranslation()
  const saveLabel = saveLabelOf(model, t)
  return (
    <div className={styles.editorFooter}>
      {model.create ? null : (
        <Button variant="subtle" color="red" onClick={model.requestDelete}>
          {t('notes.editor.deleteButton')}
        </Button>
      )}
      <span className={styles.editorSpacer} />
      <Button variant="default" onClick={model.requestClose}>
        {t('common.cancel')}
      </Button>
      <Button loading={model.pending} disabled={!model.canSubmit} onClick={model.submit}>
        {saveLabel}
      </Button>
    </div>
  )
}

interface EditorDialogsProps {
  readonly model: NoteEditorModel
  readonly note: NoteResponse | null
  readonly onClose: () => void
  readonly onDeleted?: (() => void) | undefined
}

function EditorDialogs({ model, note, onClose, onDeleted }: EditorDialogsProps): ReactElement {
  return (
    <>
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
            onDeleted?.()
          }}
        />
      ) : null}
    </>
  )
}

/** One draft owner over the desktop and phone presentations of the note editor. */
export function NoteEditor({
  note,
  create,
  listId,
  onClose,
  onSaved,
  onDeleted,
  onDirtyChange,
}: NoteEditorProps): ReactElement {
  const [initial] = useState(() => (note === null ? EMPTY_NOTE_DRAFT : draftFromNote(note)))
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  useHidePhoneFooter(isPhone)
  const model = useNoteEditorModel({
    note,
    create,
    initial,
    listId,
    onClose,
    onSaved: (saved) => {
      onSaved(saved)
      onClose()
    },
  })
  useDirtyReport(model.dirty, onDirtyChange)
  return (
    <div className={styles.editorPanel}>
      <EditorHeader model={model} phone={isPhone} />
      <NoteEditorFields model={model} />
      {model.saveError === null ? null : <SaveError onRetry={model.submit} />}
      {note === null || create ? null : (
        <div className={styles.editorAttachments}>
          <NoteAttachments key={note.id} note={note} />
        </div>
      )}
      <EditorFooter model={model} />
      <EditorDialogs model={model} note={note} onClose={onClose} onDeleted={onDeleted} />
    </div>
  )
}
