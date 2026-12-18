import { Alert, Button } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { NoteFilter } from '../model'
import styles from '../notes.module.css'
import { NotesGroups } from './NotesGroups'
import type { NoteRowActions } from './NoteRow'
import { NotesEmpty, NotesLoading, NotesLoadError } from './NotesStates'
import type { NotesScreenModel } from './useNotesScreenModel'

interface NotesListPaneProps {
  readonly model: NotesScreenModel
  readonly phone: boolean
  readonly actions: NoteRowActions
  readonly hidden?: boolean | undefined
}

interface NotesListBodyProps {
  readonly model: NotesScreenModel
  readonly phone: boolean
  readonly actions: NoteRowActions
}

function NotesListBody({ model, phone, actions }: NotesListBodyProps): ReactElement {
  const { t } = useTranslation()
  if (model.loading) {
    return <NotesLoading />
  }
  if (model.notes.length === 0) {
    const archived = model.filters.filters.archived
    const filtered = model.filters.filter !== NoteFilter.ALL
    return (
      <NotesEmpty
        archived={archived}
        filtered={filtered}
        onShowAll={model.filters.resetFilters}
        onCreate={model.editor.startCreate}
      />
    )
  }
  return (
    <>
      <NotesGroups
        notes={model.notes}
        selectedId={model.selectedId}
        phone={phone}
        tagNames={model.tagNames}
        actions={actions}
      />
      <p className={styles.count}>
        {t('notes.list.shown', { shown: model.notes.length, total: model.total })}
      </p>
      {model.hasMore ? (
        <Button variant="default" onClick={model.showMore}>
          {t('notes.list.showMore')}
        </Button>
      ) : null}
    </>
  )
}

function NotesRefreshError({ message }: { readonly message: string }): ReactElement {
  return <Alert color="red">{message}</Alert>
}

export function NotesListPane({ model, phone, actions, hidden }: NotesListPaneProps): ReactElement {
  const { t } = useTranslation()
  let body: ReactNode
  if (model.error !== null && !model.refreshingError) {
    body = <NotesLoadError onRetry={model.refetch} />
  } else {
    body = (
      <>
        {model.refreshingError ? <NotesRefreshError message={t('notes.list.loadError')} /> : null}
        <NotesListBody model={model} phone={phone} actions={actions} />
      </>
    )
  }
  return (
    <div className={styles.listPane} data-hidden={hidden === true ? true : undefined}>
      {body}
    </div>
  )
}
