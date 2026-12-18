import { Alert, Stack } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { ReactElement } from 'react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteResponse } from '../../../shared/api/generated/types'
import { DiscardChangesDialog, MOBILE_QUERY } from '../../../shared/ui'
import { NoteAppendDialog } from '../append/NoteAppendDialog'
import { NoteDeleteDialog } from '../components/NoteDeleteDialog'
import { NoteDetail } from '../components/NoteDetail'
import type { NoteDetailActions } from '../components/NoteDetail'
import { NotesFilters } from '../components/NotesFilters'
import { NotesHeader } from '../components/NotesHeader'
import { NotesListPane } from '../components/NotesListPane'
import { appendHighlightOf, useNotesScreenModel } from '../components/useNotesScreenModel'
import type { NotesScreenModel } from '../components/useNotesScreenModel'
import { NoteEditor } from '../editor/NoteEditor'
import { rememberActiveNoteList } from '../lists/activeNoteList'
import { NoteMoveDialog } from '../lists/NoteMoveDialog'
import { NoteScopeKind } from '../model'
import type { NoteScope } from '../model'
import styles from '../notes.module.css'
import { useNotesScreenActions } from './useNotesScreenActions'

interface NotesScreenProps {
  readonly scope: NoteScope
  readonly initialNoteId?: string | null | undefined
}

interface NotesDialogsProps {
  readonly model: NotesScreenModel
  readonly onDeleted: () => void
}

function NotesDialogs({ model, onDeleted }: NotesDialogsProps): ReactElement {
  const { t } = useTranslation()
  const note = model.overlays.appendingNote
  const moving = model.overlays.movingNote
  const deleting = model.overlays.deletingNote
  return (
    <>
      {model.overlays.actionError === null ? null : (
        <Alert color="red">{t('notes.actions.actionError')}</Alert>
      )}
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

function noteSaved(model: NotesScreenModel, note: NoteResponse): void {
  model.editor.stopEdit()
  model.editor.stopCreate()
  model.setSelectedId(note.id)
  model.overlays.setHighlight(null)
}

interface CreatePanelProps {
  readonly model: NotesScreenModel
  readonly scope: NoteScope
}

function CreateNotePanel({ model, scope }: CreatePanelProps): ReactElement {
  const listId = scope.kind === NoteScopeKind.LIST ? scope.listId : null
  return (
    <div className={styles.detailPane}>
      <NoteEditor
        note={null}
        create
        listId={listId}
        onClose={model.editor.stopCreate}
        onSaved={(note) => {
          noteSaved(model, note)
        }}
        onDirtyChange={model.editor.setDirty}
      />
    </div>
  )
}

function EditNotePanel({ model }: { readonly model: NotesScreenModel }): ReactElement {
  const note = model.editor.editingNote
  if (note === null) {
    return <div />
  }
  return (
    <div className={styles.detailPane}>
      <NoteEditor
        key={note.id}
        note={note}
        create={false}
        listId={null}
        onClose={model.editor.stopEdit}
        onSaved={(saved) => {
          noteSaved(model, saved)
        }}
        onDeleted={() => {
          model.editor.stopEdit()
          model.setSelectedId(null)
        }}
        onDirtyChange={model.editor.setDirty}
      />
    </div>
  )
}

interface RightPanelProps {
  readonly model: NotesScreenModel
  readonly scope: NoteScope
  readonly actions: NoteDetailActions
}

function RightPanel({ model, scope, actions }: RightPanelProps): ReactElement | null {
  if (model.editor.creating) {
    return <CreateNotePanel model={model} scope={scope} />
  }
  if (model.editor.editingNote !== null) {
    return <EditNotePanel model={model} />
  }
  if (model.selectedId !== null) {
    return (
      <NoteDetail
        noteId={model.selectedId}
        highlight={model.overlays.highlight}
        actions={actions}
      />
    )
  }
  return null
}

function hasRightPanel(model: NotesScreenModel): boolean {
  return model.editor.creating || model.editor.editingNote !== null || model.selectedId !== null
}

interface NotesChromeProps {
  readonly model: NotesScreenModel
  readonly scope: NoteScope
  readonly phone: boolean
}

function NotesChrome({ model, scope, phone }: NotesChromeProps): ReactElement {
  return (
    <>
      <NotesHeader
        title={model.title}
        count={model.total}
        scope={scope}
        phone={phone}
        archiveView={model.filters.archiveView}
        onArchiveChange={model.filters.setArchiveView}
      />
      <NotesFilters
        filter={model.filters.filter}
        sort={model.filters.sort}
        phone={phone}
        onFilterChange={model.filters.setFilter}
        onSortChange={model.filters.setSort}
      />
    </>
  )
}

function panelClassName(phone: boolean, hasPanel: boolean, editing: boolean): string | undefined {
  if (!phone || !hasPanel) {
    return styles.panelHost
  }
  return [styles.panelHost, editing ? styles.phoneEditorScreen : styles.phoneDetailScreen].join(' ')
}

export function NotesScreen({ scope, initialNoteId }: NotesScreenProps): ReactElement {
  const model = useNotesScreenModel(scope, initialNoteId ?? null)
  const activeListId = scope.kind === NoteScopeKind.LIST ? scope.listId : null
  useEffect(() => {
    rememberActiveNoteList(activeListId)
  }, [activeListId])
  const phone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const actions = useNotesScreenActions(model)
  const panel = <RightPanel model={model} scope={scope} actions={actions.detailActions} />
  const hasPanel = hasRightPanel(model)
  const editing = model.editor.creating || model.editor.editingNote !== null
  const showChrome = !(phone && hasPanel)
  return (
    <Stack gap="md" className={styles.page}>
      {showChrome ? <NotesChrome key="chrome" model={model} scope={scope} phone={phone} /> : null}
      <div key="body" className={styles.split} data-phone={phone || undefined}>
        {showChrome ? (
          <NotesListPane key="list" model={model} phone={phone} actions={actions.rowActions} />
        ) : null}
        <div
          key="panel"
          className={panelClassName(phone, hasPanel, editing)}
          data-empty={!hasPanel || undefined}
        >
          {panel}
        </div>
      </div>
      <NotesDialogs key="dialogs" model={model} onDeleted={actions.deleted} />
    </Stack>
  )
}
