import { useLockCount } from '../../vault'
import { Alert, Button, Group, Stack, Text, Title } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { NoteListResponse } from '../../../shared/api/generated/types'
import { MOBILE_QUERY, TOUCH_TARGET_REM, HeaderSlot } from '../../../shared/ui'
import { useNoteLists } from '../api/notes.queries'
import { sortNoteLists } from '../model'
import { MoveDirection, NoteListsStatus, PRECISE_POINTER_QUERY } from './model'
import type { NoteListRowActions } from './model'
import styles from './lists.module.css'
import { NoteListCard } from './NoteListCard'
import { NoteListDeleteDialog } from './NoteListDeleteDialog'
import { NoteListEditor } from './NoteListEditor'
import { NEW_NOTE_LIST, useNoteListDialogs } from './useNoteListDialogs'
import type { NoteListDialogsModel } from './useNoteListDialogs'
import { useNoteListDeleteRedirect } from './useNoteListDeleteRedirect'
import { useNoteListFromSearch } from './useNoteListFromSearch'
import { useNoteListOrder } from './useNoteListOrder'

function statusOf(query: UseQueryResult<NoteListResponse[]>): NoteListsStatus {
  if (query.isError && query.data === undefined) {
    return NoteListsStatus.ERROR
  }

  if (query.isPending) {
    return NoteListsStatus.LOADING
  }

  return NoteListsStatus.READY
}

function ScreenHeader({
  notice,
  onCreate,
}: {
  readonly notice: string | null
  readonly onCreate: () => void
}): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <div className={`app-page-header ${styles.header ?? ''}`}>
        <Title order={1}>{t('notes.lists.heading')}</Title>
        <Button onClick={onCreate}>{t('notes.nav.newList')}</Button>
        <HeaderSlot />
      </div>
      {notice === null ? null : <Alert color="red">{notice}</Alert>}
    </>
  )
}

function OrderAlert({
  pending,
  onRetry,
}: {
  readonly pending: boolean
  readonly onRetry: () => void
}): ReactElement {
  const { t } = useTranslation()

  return (
    <Alert color="red">
      <Group justify="space-between" gap="sm">
        <Text size="sm">{t('notes.lists.orderError')}</Text>
        <Button
          variant="default"
          loading={pending}
          onClick={onRetry}
          style={{ minHeight: TOUCH_TARGET_REM }}
        >
          {t('notes.lists.retryOrder')}
        </Button>
      </Group>
    </Alert>
  )
}

interface NoteListsDialogsProps {
  readonly dialogs: NoteListDialogsModel
  readonly closeEditor: () => void
  readonly closeDelete: () => void
  readonly onDeleted: () => void
}

function NoteListsDialogs({
  dialogs,
  closeEditor,
  closeDelete,
  onDeleted,
}: NoteListsDialogsProps): ReactElement {
  const editingList = dialogs.editing === NEW_NOTE_LIST ? null : dialogs.editing

  return (
    <>
      {dialogs.editing === null ? null : (
        <NoteListEditor
          key={dialogs.editing === NEW_NOTE_LIST ? NEW_NOTE_LIST : dialogs.editing.id}
          list={editingList}
          onClose={closeEditor}
          onMissing={dialogs.handleMissing}
        />
      )}
      {dialogs.deleting === null ? null : (
        <NoteListDeleteDialog
          key={dialogs.deleting.id}
          list={dialogs.deleting}
          onClose={closeDelete}
          onDeleted={onDeleted}
          onMissing={dialogs.handleMissing}
        />
      )}
    </>
  )
}

export interface NoteListsScreenOptions {
  readonly newListFromSearch?: boolean
  readonly onNewListClosed?: () => void
}

function useNoteListsModel(options: NoteListsScreenOptions) {
  const { newListFromSearch = false, onNewListClosed = () => undefined } = options
  const lists = useNoteLists()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const precisePointer = useMediaQuery(PRECISE_POINTER_QUERY, false, {
    getInitialValueInEffect: false,
  })
  const dialogs = useNoteListDialogs()
  const ordered = sortNoteLists(lists.data ?? [])
  const order = useNoteListOrder(ordered)

  useNoteListFromSearch(newListFromSearch, dialogs.openNew, dialogs.closeNew)
  const actions: NoteListRowActions = {
    onRename: dialogs.openRename,
    onMoveUp: (list) => {
      order.moveList(list, MoveDirection.UP)
    },
    onMoveDown: (list) => {
      order.moveList(list, MoveDirection.DOWN)
    },
    onDelete: dialogs.openDelete,
  }

  return {
    lists,
    status: statusOf(lists),
    ordered,
    isPhone,
    precisePointer,
    dialogs,
    order,
    actions,
    closeEditor: () => {
      dialogs.closeEditor()
      onNewListClosed()
    },
  }
}

export function NoteListsScreen(options: NoteListsScreenOptions = {}): ReactElement {
  // A lock closes the open dialogs of the catalog.
  const locks = useLockCount()

  return <NoteListsCatalog key={locks} {...options} />
}

function NoteListsCatalog({
  newListFromSearch = false,
  onNewListClosed = () => undefined,
}: NoteListsScreenOptions): ReactElement {
  const model = useNoteListsModel({ newListFromSearch, onNewListClosed })
  const redirectAfterDelete = useNoteListDeleteRedirect()
  const onDeleted = (): void => {
    const deletedId = model.dialogs.deleting?.id

    model.dialogs.closeDelete()
    if (deletedId !== undefined) {
      redirectAfterDelete(deletedId)
    }
  }

  return (
    <Stack gap="md" className={styles.page}>
      <ScreenHeader notice={model.dialogs.notice} onCreate={model.dialogs.openNew} />
      {model.order.failedMove === null ? null : (
        <OrderAlert pending={model.order.pending} onRetry={model.order.retry} />
      )}
      <NoteListCard
        status={model.status}
        lists={model.ordered}
        isPhone={model.isPhone}
        precisePointer={model.precisePointer}
        movePending={model.order.pending}
        onRetry={() => {
          void model.lists.refetch()
        }}
        actions={model.actions}
        onDrop={model.order.dropList}
      />
      <NoteListsDialogs
        dialogs={model.dialogs}
        closeEditor={model.closeEditor}
        closeDelete={model.dialogs.closeDelete}
        onDeleted={onDeleted}
      />
    </Stack>
  )
}
