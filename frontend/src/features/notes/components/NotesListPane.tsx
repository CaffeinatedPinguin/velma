import { Alert, Button, Stack } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { NoteFilter } from '../model'
import styles from '../notes.module.css'
import { NotesGroups } from './NotesGroups'
import type { NoteRowActions } from './NoteRow'
import { NotesEmpty, NotesLoading, NotesLoadError } from './NotesStates'
import type { NotesScreenModel } from './useNotesScreenModel'

interface NotesListPaneProps {
  readonly model: NotesScreenModel
  readonly actions: NoteRowActions
}

function NotesListBody({ model, actions }: NotesListPaneProps): ReactElement {
  const { t } = useTranslation()

  if (model.loading) {
    return <NotesLoading />
  }

  if (model.notes.length === 0) {
    return (
      <NotesEmpty
        archived={model.filters.filters.archived}
        filtered={model.filters.filter !== NoteFilter.ALL}
        onShowAll={model.filters.resetFilters}
      />
    )
  }

  return (
    <>
      <NotesGroups
        notes={model.notes}
        selectedId={model.editor.openId}
        tagNames={model.tagNames}
        actions={actions}
      />
      {model.hasMore ? (
        <>
          <p className={styles.count}>
            {t('notes.list.shown', { shown: model.notes.length, total: model.total })}
          </p>
          <Button variant="default" onClick={model.showMore}>
            {t('notes.list.showMore')}
          </Button>
        </>
      ) : null}
    </>
  )
}

export function NotesListPane({ model, actions }: NotesListPaneProps): ReactElement {
  const { t } = useTranslation()

  if (model.error !== null && !model.refreshingError) {
    return <NotesLoadError onRetry={model.refetch} />
  }

  return (
    <Stack gap="sm">
      {model.refreshingError ? <Alert color="red">{t('notes.list.loadError')}</Alert> : null}
      <NotesListBody model={model} actions={actions} />
    </Stack>
  )
}
