import { Alert, Button, Stack, Text, Tooltip } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement, RefObject, SyntheticEvent } from 'react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import {
  DiscardChangesDialog,
  inspectorStyles,
  MOBILE_QUERY,
  TOOLTIP_EVENTS,
  useHidePhoneFooter,
} from '../../../shared/ui'
import { NoteAttachments } from '../components/NoteAttachments'
import { NoteDeleteDialog } from '../components/NoteDeleteDialog'
import type { NoteActions } from '../components/noteActions'
import type { AppendHighlight } from '../components/useNoteModes'
import { draftFromNote, EMPTY_NOTE_DRAFT } from '../model'
import styles from '../notes.module.css'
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
  readonly highlight?: AppendHighlight | null | undefined
  readonly onClose: () => void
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

/** An opened note takes the focus, unless something inside it already has it. */
function useOpenFocus(opened: boolean): RefObject<HTMLElement | null> {
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    if (opened && section.current?.contains(document.activeElement) === false) {
      section.current.focus()
    }
  }, [opened])
  return section
}

interface AppendButtonProps {
  readonly blocked: boolean
  readonly onClick: () => void
}

/** Appending saves on the server, so unsaved content has to go first. */
function AppendButton({ blocked, onClick }: AppendButtonProps): ReactElement {
  const { t } = useTranslation()
  return (
    <Tooltip
      label={t('notes.editor.appendBlocked')}
      events={TOOLTIP_EVENTS}
      disabled={!blocked}
      withArrow
    >
      <Button
        variant="subtle"
        {...(blocked ? { 'data-disabled': true, 'aria-disabled': true } : {})}
        onClick={() => {
          if (!blocked) {
            onClick()
          }
        }}
      >
        {t('notes.actions.append')}
      </Button>
    </Tooltip>
  )
}

interface FooterProps {
  readonly model: NoteEditorModel
  readonly note: NoteResponse | null
  readonly actions: NoteActions | undefined
}

function saveLabelOf(pending: boolean, create: boolean): string {
  if (pending) {
    return 'notes.editor.saving'
  }
  return create ? 'notes.editor.create' : 'notes.editor.save'
}

function FooterActions({ model, note, actions }: FooterProps): ReactElement {
  const { t } = useTranslation()
  const archived = note?.archived === true
  return (
    <div className={inspectorStyles.footerActions}>
      {note === null || archived || actions === undefined ? null : (
        <AppendButton
          blocked={model.contentDirty}
          onClick={() => {
            actions.onAppend(note)
          }}
        />
      )}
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

function EditorFooter({ model, note, actions }: FooterProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={inspectorStyles.footer}>
      {note === null ? null : (
        /* The phone footer has no room for it; the "⋯" menu deletes there. */
        <Button variant="subtle" color="red" visibleFrom="sm" onClick={model.requestDelete}>
          {t('notes.editor.deleteButton')}
        </Button>
      )}
      <FooterActions model={model} note={note} actions={actions} />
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

function SaveError({ onRetry }: { readonly onRetry: () => void }): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={inspectorStyles.errors}>
      <Alert color="red" title={t('notes.editor.saveError')}>
        <Button variant="default" onClick={onRetry}>
          {t('notes.editor.retry')}
        </Button>
      </Alert>
    </div>
  )
}

interface EditorFormProps extends FooterProps {
  readonly highlight: AppendHighlight | null
}

function EditorForm({ model, note, actions, highlight }: EditorFormProps): ReactElement {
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
        <NoteEditorFields model={model} archived={archived} highlight={highlight} />
        {note === null ? null : (
          <Stack gap="0" className={styles.editorAttachments}>
            <NoteAttachments key={note.id} note={note} />
          </Stack>
        )}
      </div>
      <NoteEditorProperties model={model} note={note} onMove={actions?.onMove} />
      {model.saveError === null ? null : <SaveError onRetry={model.submit} />}
      <EditorFooter model={model} note={note} actions={actions} />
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
  highlight = null,
  onClose,
  onDirtyChange,
}: NoteEditorProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  useHidePhoneFooter(isPhone)
  const initial = note === null ? EMPTY_NOTE_DRAFT : draftFromNote(note)
  const model = useNoteEditorModel({ note, initial, listId, onClose, onSaved: onClose })
  useDirtyReport(model.dirty, onDirtyChange)
  const title = t(note === null ? 'notes.editor.createTitle' : 'notes.editor.editTitle')
  const section = useOpenFocus(note !== null)
  const Header = isPhone ? PhoneHeader : DesktopHeader
  return (
    <section ref={section} tabIndex={-1} className={inspectorStyles.editor} aria-label={title}>
      <Header title={title} note={note} actions={actions} onClose={model.requestClose} />
      <EditorForm model={model} note={note} actions={actions} highlight={highlight} />
      <EditorDialogs model={model} note={note} onClose={onClose} />
    </section>
  )
}
