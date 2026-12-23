import { Alert, Stack } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { NOTE_REQUEST_CONTENT_MAX_LENGTH } from '../../../shared/api/generated/limits'
import {
  DiscardChangesDialog,
  inspectorStyles,
  MOBILE_QUERY,
  QuickAddForm,
} from '../../../shared/ui'
import { NoteAppendDialog } from '../append/NoteAppendDialog'
import { NoteDeleteDialog } from '../components/NoteDeleteDialog'
import { NotesFilters } from '../components/NotesFilters'
import { NotesHeader } from '../components/NotesHeader'
import { NotesListPane } from '../components/NotesListPane'
import { appendHighlightOf, useNotesScreenModel } from '../components/useNotesScreenModel'
import type { NotesScreenModel } from '../components/useNotesScreenModel'
import { useQuickAddNote } from '../components/useQuickAddNote'
import { NoteInspector } from '../editor/NoteInspector'
import { rememberActiveNoteList } from '../lists/activeNoteList'
import { NoteMoveDialog } from '../lists/NoteMoveDialog'
import { NoteScopeKind } from '../model'
import type { NoteScope } from '../model'
import styles from '../notes.module.css'
import { useLockCount } from '../../vault'
import { useLeaveEncryptedList } from './useLeaveEncryptedList'
import { useNotesScreenActions } from './useNotesScreenActions'
import type { NotesScreenActions } from './useNotesScreenActions'

interface NotesScreenProps {
  readonly scope: NoteScope
  readonly initialNoteId?: string | null | undefined
}

interface NotesDialogsProps {
  readonly model: NotesScreenModel
  readonly onDeleted: () => void
}

function NotesDialogs({ model, onDeleted }: NotesDialogsProps): ReactElement {
  const note = model.overlays.appendingNote
  const moving = model.overlays.movingNote
  const deleting = model.overlays.deletingNote

  return (
    <>
      {note === null ? null : (
        <NoteAppendDialog
          note={note}
          onClose={model.overlays.stopAppend}
          onAppended={(result, fragment) => {
            model.overlays.setHighlight(
              appendHighlightOf(result.note.id, result.appendedContentStart, fragment),
            )
            model.overlays.stopAppend()
          }}
        />
      )}
      {moving === null ? null : <NoteMoveDialog note={moving} onClose={model.overlays.stopMove} />}
      {deleting === null ? null : (
        <NoteDeleteDialog
          noteId={deleting.id}
          onClose={model.overlays.stopDelete}
          onDeleted={onDeleted}
        />
      )}
      {model.editor.pendingSwitch ? (
        <DiscardChangesDialog
          onCancel={model.editor.cancelSwitch}
          onDiscard={model.editor.confirmSwitch}
        />
      ) : null}
    </>
  )
}

function NotesQuickAdd({ listId }: { readonly listId: string | null }): ReactElement {
  const { t } = useTranslation()
  const add = useQuickAddNote(listId)

  return (
    <QuickAddForm
      add={add}
      maxLength={NOTE_REQUEST_CONTENT_MAX_LENGTH}
      label={t('notes.list.quickLabel')}
      placeholder={t('notes.list.quickPlaceholder')}
      errorText={t('notes.list.addError')}
      retryLabel={t('notes.list.retry')}
    />
  )
}

interface NotesMainProps {
  readonly model: NotesScreenModel
  readonly scope: NoteScope
  readonly actions: NotesScreenActions
}

function NotesMain({ model, scope, actions }: NotesMainProps): ReactElement {
  const { t } = useTranslation()
  const phone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const listId = scope.kind === NoteScopeKind.LIST ? scope.listId : null

  return (
    <Stack gap="md" className={styles.page}>
      <NotesHeader
        title={model.title}
        count={model.loading ? null : model.total}
        scope={scope}
        phone={phone}
        archiveView={model.filters.archiveView}
        onArchiveChange={model.filters.setArchiveView}
      />
      {model.filters.filters.archived ? null : <NotesQuickAdd key={listId} listId={listId} />}
      <NotesFilters
        filter={model.filters.filter}
        sort={model.filters.sort}
        phone={phone}
        onFilterChange={model.filters.setFilter}
        onSortChange={model.filters.setSort}
      />
      {model.overlays.actionError === null ? null : (
        <Alert color="red">{t('notes.actions.actionError')}</Alert>
      )}
      <NotesListPane model={model} actions={actions.rowActions} />
    </Stack>
  )
}

/** A lock starts the screen afresh: no draft or dialog keeps decrypted text. */
export function NotesScreen(props: NotesScreenProps): ReactElement {
  const locks = useLockCount()

  useLeaveEncryptedList(props.scope.kind === NoteScopeKind.LIST ? props.scope.listId : null)

  return <NotesWorkspace key={locks} {...props} />
}

/** The list with the note inspector beside it, the same layout as the task screens. */
function NotesWorkspace({ scope, initialNoteId }: NotesScreenProps): ReactElement {
  const model = useNotesScreenModel(scope, initialNoteId ?? null)
  const activeListId = scope.kind === NoteScopeKind.LIST ? scope.listId : null

  useEffect(() => {
    rememberActiveNoteList(activeListId)
  }, [activeListId])
  const actions = useNotesScreenActions(model)

  const openId = model.editor.openId

  return (
    <div className={inspectorStyles.layout} data-editor-open={openId === null ? undefined : true}>
      <div className={inspectorStyles.content}>
        <NotesMain model={model} scope={scope} actions={actions} />
      </div>
      {openId === null ? null : (
        <div className={inspectorStyles.panel}>
          <NoteInspector
            key={openId}
            noteId={openId}
            highlight={model.overlays.highlight}
            actions={actions.rowActions}
            onClose={model.editor.close}
            onDirtyChange={model.editor.setDirty}
          />
        </div>
      )}
      <NotesDialogs model={model} onDeleted={actions.deleted} />
    </div>
  )
}
